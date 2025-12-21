import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface BookingChatRoom {
  bookingId: string;
  experienceName: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: 'pending' | 'ongoing' | 'completed' | 'cancelled';
  completedAt: string | null;
  otherUserId: string;
  otherUserName: string;
  otherUserAvatar: string | null;
  lastMessage: string | null;
  lastMessageTime: string | null;
  unreadCount: number;
}

export interface ChatMessage {
  id: string;
  booking_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

// Status priority for sorting (lower = higher priority)
const STATUS_PRIORITY: Record<string, number> = {
  ongoing: 0,
  pending: 1,
  completed: 2,
  cancelled: 3,
};

// Check if chat is enabled for a booking (show in list)
export const isChatEnabled = (status: string): boolean => {
  return status === 'ongoing' || status === 'completed' || status === 'cancelled';
};

// Check if chat is fully active (can send messages)
export const canSendChatMessage = (status: string, completedAt?: string | null): boolean => {
  // Only allow messaging when trip is ongoing
  if (status === 'ongoing') return true;
  
  // For completed bookings, allow messaging for 12 hours after completion
  if (status === 'completed' && completedAt) {
    const completionTime = new Date(completedAt);
    const now = new Date();
    const hoursDiff = (now.getTime() - completionTime.getTime()) / (1000 * 60 * 60);
    return hoursDiff <= 12;
  }
  
  return false;
};

// Sort chat rooms by status priority, then by last message time
export const sortChatRooms = (rooms: BookingChatRoom[]): BookingChatRoom[] => {
  return [...rooms].sort((a, b) => {
    // First sort by status priority
    const statusDiff = (STATUS_PRIORITY[a.status] ?? 3) - (STATUS_PRIORITY[b.status] ?? 3);
    if (statusDiff !== 0) return statusDiff;
    
    // Then sort by last message time (most recent first)
    const aTime = a.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
    const bTime = b.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
    return bTime - aTime;
  });
};

// Hook to fetch chats based on active mode
export const useBookingChats = () => {
  const { user, activeMode } = useAuth();
  const [chatRooms, setChatRooms] = useState<BookingChatRoom[]>([]);

  const fetchChatRooms = async (): Promise<BookingChatRoom[]> => {
    if (!user) return [];

    // Fetch based on active mode
    let bookingsQuery;
    
    if (activeMode === "buddy") {
      // In Buddy mode - fetch bookings where user is the buddy
      const { data: buddyProfile } = await supabase
        .from('buddy_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!buddyProfile) return [];

      bookingsQuery = supabase
        .from('bookings')
        .select(`
          id,
          booking_date,
          start_time,
          end_time,
          status,
          completed_at,
          tourist_id,
          experiences (name)
        `)
        .eq('buddy_id', buddyProfile.id)
        .in('status', ['ongoing', 'completed', 'cancelled']);
    } else {
      // In Tourist mode - fetch bookings where user is the tourist
      bookingsQuery = supabase
        .from('bookings')
        .select(`
          id,
          booking_date,
          start_time,
          end_time,
          status,
          completed_at,
          buddy_id,
          experiences (name),
          buddy_profiles!bookings_buddy_id_fkey (
            user_id
          )
        `)
        .eq('tourist_id', user.id)
        .in('status', ['ongoing', 'completed', 'cancelled']);
    }

    const { data: bookings, error: bookingsError } = await bookingsQuery;
    if (bookingsError) throw bookingsError;
    if (!bookings || bookings.length === 0) return [];

    // Build chat rooms from bookings
    const rooms: BookingChatRoom[] = [];

    for (const booking of bookings) {
      // Determine the other user's ID based on mode
      let otherUserId: string;
      if (activeMode === "buddy") {
        otherUserId = (booking as any).tourist_id;
      } else {
        otherUserId = (booking as any).buddy_profiles?.user_id;
      }

      if (!otherUserId) continue;

      // Fetch other user's profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', otherUserId)
        .single();

      // Fetch last message and unread count for this booking
      const { data: messages } = await supabase
        .from('messages')
        .select('id, content, created_at, is_read, receiver_id')
        .eq('booking_id', booking.id)
        .order('created_at', { ascending: false })
        .limit(10);

      const lastMsg = messages?.[0];
      const unreadCount = messages?.filter(
        m => m.receiver_id === user.id && !m.is_read
      ).length || 0;

      rooms.push({
        bookingId: booking.id,
        experienceName: (booking as any).experiences?.name || 'Unknown Experience',
        bookingDate: booking.booking_date,
        startTime: booking.start_time,
        endTime: booking.end_time,
        status: booking.status as BookingChatRoom['status'],
        completedAt: (booking as any).completed_at || null,
        otherUserId,
        otherUserName: profile?.full_name || 'Unknown User',
        otherUserAvatar: profile?.avatar_url || null,
        lastMessage: lastMsg?.content || null,
        lastMessageTime: lastMsg?.created_at || null,
        unreadCount,
      });
    }

    return sortChatRooms(rooms);
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['booking-chats', user?.id, activeMode],
    queryFn: fetchChatRooms,
    enabled: !!user,
  });

  // Real-time subscription for new messages
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('booking-chats-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        () => refetch()
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bookings',
        },
        () => refetch()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, refetch]);

  useEffect(() => {
    if (data) setChatRooms(data);
  }, [data]);

  return { chatRooms, isLoading, refetch };
};

export const useBookingMessages = (bookingId: string | null) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const fetchMessages = async (): Promise<ChatMessage[]> => {
    if (!user || !bookingId) return [];

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('booking_id', bookingId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['booking-messages', bookingId],
    queryFn: fetchMessages,
    enabled: !!user && !!bookingId,
  });

  // Real-time subscription for this booking's messages
  useEffect(() => {
    if (!user || !bookingId) return;

    const channel = supabase
      .channel(`booking-messages-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `booking_id=eq.${bookingId}`,
        },
        (payload) => {
          const newMsg = payload.new as ChatMessage;
          setMessages((prev) => [...prev, newMsg]);
          
          // Mark as read if we're the receiver
          if (newMsg.receiver_id === user.id) {
            supabase
              .from('messages')
              .update({ is_read: true })
              .eq('id', newMsg.id)
              .then();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, bookingId]);

  useEffect(() => {
    if (data) setMessages(data);
  }, [data]);

  // Mark messages as read when opening conversation
  useEffect(() => {
    if (!user || !bookingId) return;

    supabase
      .from('messages')
      .update({ is_read: true })
      .eq('booking_id', bookingId)
      .eq('receiver_id', user.id)
      .then();
  }, [user, bookingId]);

  const sendMessageMutation = useMutation({
    mutationFn: async ({ content, receiverId }: { content: string; receiverId: string }) => {
      if (!user || !bookingId) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          receiver_id: receiverId,
          content,
          booking_id: bookingId,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking-chats'] });
    },
  });

  return {
    messages,
    isLoading,
    sendMessage: sendMessageMutation.mutate,
    isSending: sendMessageMutation.isPending,
  };
};

// Get booking info for a specific booking
export const useBookingInfo = (bookingId: string | null) => {
  return useQuery({
    queryKey: ['booking-info', bookingId],
    queryFn: async () => {
      if (!bookingId) return null;

      const { data, error } = await supabase
        .from('bookings')
        .select(`
          id,
          booking_date,
          start_time,
          end_time,
          status,
          updated_at,
          experiences (name)
        `)
        .eq('id', bookingId)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!bookingId,
  });
};
