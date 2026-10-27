import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

// Fetch all users with their profiles and roles
export const useAdminUsers = () => {
  return useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch roles for all users
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('*');

      if (rolesError) throw rolesError;

      // Fetch buddy profiles
      const { data: buddyProfiles, error: buddyError } = await supabase
        .from('buddy_profiles')
        .select('*');

      if (buddyError) throw buddyError;

      // Combine data
      return profiles.map(profile => ({
        ...profile,
        roles: roles.filter(r => r.user_id === profile.id).map(r => r.role),
        buddyProfile: buddyProfiles.find(bp => bp.user_id === profile.id),
      }));
    },
  });
};

// Fetch all bookings for monitoring
export const useAdminBookings = () => {
  return useQuery({
    queryKey: ['admin-bookings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          experiences (name, base_price),
          buddy_profiles!bookings_buddy_id_fkey (
            id,
            user_id,
            verification_status,
            is_verified
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch tourist and buddy profile names
      const touristIds = [...new Set(data.map(b => b.tourist_id))];
      const buddyUserIds = [...new Set(data.map(b => b.buddy_profiles?.user_id).filter(Boolean))];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', [...touristIds, ...buddyUserIds]);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return data.map(booking => ({
        ...booking,
        touristProfile: profileMap.get(booking.tourist_id),
        buddyUserProfile: booking.buddy_profiles?.user_id 
          ? profileMap.get(booking.buddy_profiles.user_id) 
          : null,
      }));
    },
  });
};

// Fetch pending buddy verifications
export const useAdminBuddyVerifications = () => {
  return useQuery({
    queryKey: ['admin-buddy-verifications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('buddy_profiles')
        .select('*')
        .in('verification_status', ['pending', 'not_applied'])
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch user profiles
      const userIds = data.map(bp => bp.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return data.map(buddy => ({
        ...buddy,
        profile: profileMap.get(buddy.user_id),
      }));
    },
  });
};

// Fetch all reports
export const useAdminReports = () => {
  return useQuery({
    queryKey: ['admin-reports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // For experience reports, extract experience ID and find the buddy
      const experienceReports = data.filter(r => r.reason?.includes('[Experience ID:'));
      const experienceIds: string[] = [];
      
      experienceReports.forEach(r => {
        const match = r.reason.match(/\[Experience ID: ([a-f0-9-]+)\]/);
        if (match) experienceIds.push(match[1]);
      });

      // Get buddy user IDs for experiences
      let experienceBuddyMap = new Map<string, string>();
      if (experienceIds.length > 0) {
        const { data: buddyServices } = await supabase
          .from('buddy_services')
          .select('experience_id, buddy_id, buddy_profiles!inner(user_id)')
          .in('experience_id', experienceIds);

        buddyServices?.forEach((bs: any) => {
          experienceBuddyMap.set(bs.experience_id, bs.buddy_profiles?.user_id);
        });
      }

      // Collect all user IDs including buddy user IDs from experience reports
      const userIds = [...new Set([
        ...data.map(r => r.reporter_id),
        ...data.filter(r => r.reported_user_id).map(r => r.reported_user_id),
        ...Array.from(experienceBuddyMap.values()),
      ])].filter(Boolean) as string[];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return data.map(report => {
        // For experience reports, get the buddy's user ID
        let reportedUserId = report.reported_user_id;
        if (!reportedUserId && report.reason?.includes('[Experience ID:')) {
          const match = report.reason.match(/\[Experience ID: ([a-f0-9-]+)\]/);
          if (match) {
            reportedUserId = experienceBuddyMap.get(match[1]) || null;
          }
        }

        return {
          ...report,
          reporterProfile: profileMap.get(report.reporter_id),
          reportedUserProfile: reportedUserId 
            ? profileMap.get(reportedUserId) 
            : null,
          // Store the derived reported_user_id for actions
          derived_reported_user_id: reportedUserId,
        };
      });
    },
  });
};

// Fetch chat flags
export const useAdminChatFlags = () => {
  return useQuery({
    queryKey: ['admin-chat-flags'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chat_flags')
        .select(`
          *,
          messages (
            id,
            content,
            sender_id,
            receiver_id,
            booking_id,
            created_at
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch user profiles for senders and flaggers
      const userIds = [...new Set([
        ...data.map(f => f.flagged_by),
        ...data.map(f => f.messages?.sender_id).filter(Boolean),
        ...data.map(f => f.messages?.receiver_id).filter(Boolean),
      ])];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', userIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return data.map(flag => ({
        ...flag,
        flaggerProfile: profileMap.get(flag.flagged_by),
        senderProfile: flag.messages?.sender_id 
          ? profileMap.get(flag.messages.sender_id) 
          : null,
      }));
    },
  });
};

// Fetch content moderation items
export const useAdminContentModeration = () => {
  return useQuery({
    queryKey: ['admin-content-moderation'],
    queryFn: async () => {
      const { data: experiences, error } = await supabase
        .from('experiences')
        .select('*')
        .eq('approval_status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;

      return experiences;
    },
  });
};

// Fetch admin activity logs
export const useAdminActivityLogs = () => {
  return useQuery({
    queryKey: ['admin-activity-logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      // Fetch admin profiles
      const adminIds = [...new Set(data.map(log => log.admin_id))];
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name, email')
        .in('id', adminIds);

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return data.map(log => ({
        ...log,
        adminProfile: profileMap.get(log.admin_id),
      }));
    },
  });
};

// Fetch user warnings
export const useAdminUserWarnings = (userId?: string) => {
  return useQuery({
    queryKey: ['admin-user-warnings', userId],
    queryFn: async () => {
      let query = supabase
        .from('user_warnings')
        .select('*')
        .order('created_at', { ascending: false });

      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
};

// Fetch escrow transactions
export const useAdminEscrowTransactions = () => {
  return useQuery({
    queryKey: ['admin-escrow-transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('escrow_transactions')
        .select(`
          *,
          bookings (
            id,
            tourist_id,
            booking_date,
            status
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
  });
};

// Mutations
export const useUpdateUserSuspension = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      isSuspended,
      suspensionReason,
      suspensionUntil,
    }: {
      userId: string;
      isSuspended: boolean;
      suspensionReason?: string;
      suspensionUntil?: string;
    }) => {
      const { error } = await supabase
        .from('profiles')
        .update({
          is_suspended: isSuspended,
          suspension_reason: suspensionReason || null,
          suspension_until: suspensionUntil || null,
        })
        .eq('id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
};

export const useUpdateBookingStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      bookingId,
      status,
    }: {
      bookingId: string;
      status: 'pending' | 'ongoing' | 'completed' | 'cancelled';
    }) => {
      const { error } = await supabase
        .from('bookings')
        .update({ status })
        .eq('id', bookingId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    },
  });
};

export const useUpdateBuddyVerification = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      buddyId,
      verificationStatus,
      isVerified,
    }: {
      buddyId: string;
      verificationStatus: string;
      isVerified: boolean;
    }) => {
      const { error } = await supabase
        .from('buddy_profiles')
        .update({
          verification_status: verificationStatus,
          is_verified: isVerified,
        })
        .eq('id', buddyId);

      if (error) throw error;

      // Ensure approved buddies get the 'buddy' role
      if (isVerified) {
        const { data: bp } = await supabase
          .from('buddy_profiles')
          .select('user_id')
          .eq('id', buddyId)
          .maybeSingle();
        if (bp?.user_id) {
          const { data: existing } = await supabase
            .from('user_roles')
            .select('id')
            .eq('user_id', bp.user_id)
            .eq('role', 'buddy')
            .maybeSingle();
          if (!existing) {
            const { error: roleError } = await supabase
              .from('user_roles')
              .insert({ user_id: bp.user_id, role: 'buddy' });
            if (roleError) throw roleError;
          }
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-buddy-verifications'] });
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
};

export const useUpdateReportStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reportId,
      status,
      resolutionNotes,
      resolvedBy,
    }: {
      reportId: string;
      status: string;
      resolutionNotes?: string;
      resolvedBy?: string;
    }) => {
      const { error } = await supabase
        .from('reports')
        .update({
          status,
          resolution_notes: resolutionNotes,
          resolved_by: resolvedBy,
          resolved_at: status === 'resolved' || status === 'dismissed' ? new Date().toISOString() : null,
        })
        .eq('id', reportId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    },
  });
};

export const useCreateUserWarning = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      issuedBy,
      reason,
      severity,
      suspensionUntil,
    }: {
      userId: string;
      issuedBy: string;
      reason: string;
      severity: 'warning' | 'temporary_suspension' | 'permanent_ban';
      suspensionUntil?: string;
    }) => {
      const { error } = await supabase
        .from('user_warnings')
        .insert({
          user_id: userId,
          issued_by: issuedBy,
          reason,
          severity,
          suspension_until: suspensionUntil,
        });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-user-warnings'] });
    },
  });
};

export const useUpdateChatDisabled = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      chatDisabled,
    }: {
      userId: string;
      chatDisabled: boolean;
    }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ chat_disabled: chatDisabled })
        .eq('id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
};

export const useUpdateExperienceApproval = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      experienceId,
      approvalStatus,
      isApproved,
    }: {
      experienceId: string;
      approvalStatus: 'approved' | 'rejected';
      isApproved: boolean;
    }) => {
      const { error } = await supabase
        .from('experiences')
        .update({
          approval_status: approvalStatus,
          is_approved: isApproved,
        })
        .eq('id', experienceId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-content-moderation'] });
    },
  });
};

export const useToggleAdminRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      makeAdmin,
    }: {
      userId: string;
      makeAdmin: boolean;
    }) => {
      if (makeAdmin) {
        // Add admin role
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, role: 'admin' });
        if (error) throw error;
      } else {
        // Remove admin role
        const { error } = await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .eq('role', 'admin');
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });
};

export const useUpdateChatFlag = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      flagId,
      status,
      actionTaken,
      reviewedBy,
    }: {
      flagId: string;
      status: string;
      actionTaken?: string;
      reviewedBy?: string;
    }) => {
      const { error } = await supabase
        .from('chat_flags')
        .update({
          status,
          action_taken: actionTaken,
          reviewed_by: reviewedBy,
        })
        .eq('id', flagId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-chat-flags'] });
    },
  });
};

// Dashboard stats
export const useAdminDashboardStats = () => {
  return useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: async () => {
      const [
        { count: totalUsers },
        { count: totalBuddies },
        { count: totalBookings },
        { count: pendingBookings },
        { count: pendingReports },
        { count: pendingVerifications },
        { count: pendingChatFlags },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('buddy_profiles').select('*', { count: 'exact', head: true }),
        supabase.from('bookings').select('*', { count: 'exact', head: true }),
        supabase.from('bookings').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('buddy_profiles').select('*', { count: 'exact', head: true }).eq('verification_status', 'pending'),
        supabase.from('chat_flags').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

      return {
        totalUsers: totalUsers || 0,
        totalBuddies: totalBuddies || 0,
        totalBookings: totalBookings || 0,
        pendingBookings: pendingBookings || 0,
        pendingReports: pendingReports || 0,
        pendingVerifications: pendingVerifications || 0,
        pendingChatFlags: pendingChatFlags || 0,
      };
    },
  });
};

// Platform earnings stats
export const useAdminPlatformEarnings = () => {
  return useQuery({
    queryKey: ['admin-platform-earnings'],
    queryFn: async () => {
      // Get all completed bookings for gross volume calculation
      const { data: completedBookings, error: bookingsError } = await supabase
        .from('bookings')
        .select('total_price')
        .in('status', ['completed', 'ongoing']);

      if (bookingsError) throw bookingsError;

      // Calculate gross volume from all completed/ongoing bookings
      let totalGrossVolume = 0;
      completedBookings?.forEach(b => {
        totalGrossVolume += Number(b.total_price);
      });

      // Get escrow transactions for platform fees from completed bookings
      const { data: escrowData, error: escrowError } = await supabase
        .from('escrow_transactions')
        .select('platform_fee, status');

      if (escrowError) throw escrowError;

      let platformFeesFromBookings = 0;
      escrowData?.forEach((e) => {
        if (e.status === 'released') {
          platformFeesFromBookings += Number(e.platform_fee);
        }
      });

      // Get cancellation fees earned by platform
      // Platform earns 10% from cancellations (buddy gets 20%, platform gets 10%)
      const { data: cancelTransactions, error: cancelError } = await supabase
        .from('transaction_history')
        .select('amount, booking_id')
        .eq('transaction_type', 'cancellation_fee');

      if (cancelError) throw cancelError;

      // Platform fee from cancellations = cancellation_fee * 0.5 (buddy gets 20%, platform gets 10% = half of buddy's share)
      let platformFeesFromCancellations = 0;
      const processedBookings = new Set<string>();
      cancelTransactions?.forEach((t) => {
        if (!processedBookings.has(t.booking_id)) {
          platformFeesFromCancellations += Number(t.amount) * 0.5;
          processedBookings.add(t.booking_id);
        }
      });

      const totalPlatformEarnings = platformFeesFromBookings + platformFeesFromCancellations;

      return {
        totalGrossVolume,
        platformFeesFromBookings,
        platformFeesFromCancellations,
        totalPlatformEarnings,
      };
    },
  });
};
