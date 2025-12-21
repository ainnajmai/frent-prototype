import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export type MisconductType = 'inappropriate_behavior' | 'scam' | 'harassment' | 'spam' | 'other';

interface CreateReportParams {
  reportedUserId?: string;
  reportedBookingId?: string;
  reportType: MisconductType;
  reason: string;
  evidenceUrls?: string[];
}

export const useCreateReport = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({ reportedUserId, reportedBookingId, reportType, reason, evidenceUrls }: CreateReportParams) => {
      if (!user) throw new Error('Must be logged in to submit a report');

      const insertData: {
        reporter_id: string;
        reported_user_id: string | null;
        reported_booking_id: string | null;
        report_type: string;
        reason: string;
        evidence: string | null;
        status: string;
      } = {
        reporter_id: user.id,
        reported_user_id: reportedUserId || null,
        reported_booking_id: reportedBookingId || null,
        report_type: reportType,
        reason,
        evidence: evidenceUrls && evidenceUrls.length > 0 ? evidenceUrls.join(',') : null,
        status: 'pending',
      };

      const { data, error } = await supabase
        .from('reports')
        .insert(insertData)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    },
  });
};

export const uploadReportEvidence = async (userId: string, file: File): Promise<string> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from('report-evidence')
    .upload(fileName, file);

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from('report-evidence')
    .getPublicUrl(fileName);

  return data.publicUrl;
};
