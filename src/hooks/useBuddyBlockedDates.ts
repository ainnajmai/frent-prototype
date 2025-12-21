import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface BlockedDate {
  id: string;
  buddy_id: string;
  blocked_date: string;
  reason: string | null;
  created_at: string;
}

export const useBuddyBlockedDates = (buddyId?: string) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['buddy-blocked-dates', buddyId],
    queryFn: async () => {
      if (!buddyId) return [];
      
      const { data, error } = await supabase
        .from('buddy_blocked_dates')
        .select('*')
        .eq('buddy_id', buddyId)
        .order('blocked_date', { ascending: true });
      
      if (error) throw error;
      return data as BlockedDate[];
    },
    enabled: !!buddyId,
  });
};

export const useMyBlockedDates = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['my-blocked-dates', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      // Get buddy profile id
      const { data: buddyProfile } = await supabase
        .from('buddy_profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (!buddyProfile) return [];
      
      const { data, error } = await supabase
        .from('buddy_blocked_dates')
        .select('*')
        .eq('buddy_id', buddyProfile.id)
        .order('blocked_date', { ascending: true });
      
      if (error) throw error;
      return data as BlockedDate[];
    },
    enabled: !!user,
  });
};

export const useAddBlockedDate = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ date, reason }: { date: string; reason?: string }) => {
      if (!user) throw new Error('Not authenticated');
      
      // Get buddy profile id
      const { data: buddyProfile } = await supabase
        .from('buddy_profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (!buddyProfile) throw new Error('No buddy profile found');
      
      const { data, error } = await supabase
        .from('buddy_blocked_dates')
        .insert({
          buddy_id: buddyProfile.id,
          blocked_date: date,
          reason: reason || null,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-blocked-dates'] });
      queryClient.invalidateQueries({ queryKey: ['buddy-blocked-dates'] });
    },
  });
};

export const useAddBlockedDateRange = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async ({ startDate, endDate, reason }: { startDate: string; endDate: string; reason?: string }) => {
      if (!user) throw new Error('Not authenticated');
      
      // Get buddy profile id
      const { data: buddyProfile } = await supabase
        .from('buddy_profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (!buddyProfile) throw new Error('No buddy profile found');
      
      // Generate all dates in the range
      const start = new Date(startDate);
      const end = new Date(endDate);
      const dates: string[] = [];
      
      const current = new Date(start);
      while (current <= end) {
        dates.push(current.toISOString().split('T')[0]);
        current.setDate(current.getDate() + 1);
      }
      
      // Insert all dates
      const { data, error } = await supabase
        .from('buddy_blocked_dates')
        .insert(
          dates.map(date => ({
            buddy_id: buddyProfile.id,
            blocked_date: date,
            reason: reason || null,
          }))
        )
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-blocked-dates'] });
      queryClient.invalidateQueries({ queryKey: ['buddy-blocked-dates'] });
    },
  });
};

export const useRemoveBlockedDate = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('buddy_blocked_dates')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-blocked-dates'] });
      queryClient.invalidateQueries({ queryKey: ['buddy-blocked-dates'] });
    },
  });
};
