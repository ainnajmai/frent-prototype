import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAdmin } from '@/contexts/AdminContext';
import type { ExperienceAction } from '@/lib/experience-management';

export function useAdminExperiences() {
  const { isAdmin } = useAdmin();
  return useQuery({
    queryKey: ['admin-all-experiences'],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('admin_experience_list');
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useManageAdminExperience() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ experienceId, action }: { experienceId: string; action: ExperienceAction }) => {
      const { error } = await supabase.rpc('admin_manage_experience', {
        _experience_id: experienceId,
        _action: action,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await Promise.all([
        'admin-all-experiences', 'admin-content-moderation', 'admin-activity-logs',
        'available-services', 'experiences', 'buddy-services', 'my-buddy-services', 'service-by-id',
      ].map(key => queryClient.invalidateQueries({ queryKey: [key] })));
    },
  });
}