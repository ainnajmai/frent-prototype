import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface UserReport {
  id: string;
  report_type: string;
  reason: string;
  evidence: string | null;
  status: string;
  created_at: string;
  resolution_notes: string | null;
  resolved_at: string | null;
  reported_user_id: string | null;
  reported_booking_id: string | null;
  reported_user?: {
    full_name: string | null;
    avatar_url: string | null;
  };
}

export const useUserReports = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['user-reports', user?.id],
    queryFn: async (): Promise<UserReport[]> => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('reports')
        .select(`
          id,
          report_type,
          reason,
          evidence,
          status,
          created_at,
          resolution_notes,
          resolved_at,
          reported_user_id,
          reported_booking_id
        `)
        .eq('reporter_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch reported user profiles
      const reportsWithProfiles = await Promise.all(
        (data || []).map(async (report) => {
          if (report.reported_user_id) {
            const { data: profileData } = await supabase
              .from('profiles')
              .select('full_name, avatar_url')
              .eq('id', report.reported_user_id)
              .single();
            
            return {
              ...report,
              reported_user: profileData || undefined,
            };
          }
          return report;
        })
      );

      return reportsWithProfiles;
    },
    enabled: !!user,
  });
};
