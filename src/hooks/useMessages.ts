import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Message {
  id: string;
  booking_id: string | null;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender_profile?: {
    full_name: string | null;
    avatar_url: string | null;
  };
}

export interface BookingInfo {
  id: string;
  experience_name: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  total_price: number;
  status: string;
  updated_at?: string;
}

export interface Conversation {
  id: string;
  otherUserId: string;
  otherUserName: string;
  otherUserAvatar: string | null;
  lastMessage: string;
  lastMessageTime: string;
  unread: boolean;
  booking?: BookingInfo;
}

// Check if messaging is allowed (ongoing or within 12 hours of completion)
export const canSendMessage = (booking: BookingInfo | undefined): boolean => {
  if (!booking) return false;
  
  if (booking.status === 'ongoing') return true;
  
  if (booking.status === 'completed' && booking.updated_at) {
    const completedAt = new Date(booking.updated_at);
    const now = new Date();
    const hoursDiff = (now.getTime() - completedAt.getTime()) / (1000 * 60 * 60);
    return hoursDiff <= 12;
  }
  
  return false;
};

// Check if ANY booking allows messaging
export const canSendMessageToUser = (bookings: BookingInfo[]): boolean => {
  return bookings.some(booking => canSendMessage(booking));
};

export const useConversations = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);

  const fetchConversations = async () => {
    if (!user) return [];

    // Get all messages where user is sender or receiver
    const { data: messages, error } = await supabase
      .from('messages')
      .select(`
        *,
        bookings (
          id,
          booking_date,
          start_time,
          end_time,
          total_price,
          status,
          updated_at,
          experiences (name)
        )
      `)
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (!messages || messages.length === 0) return [];

    // Group messages by conversation partner
    const conversationMap = new Map<string, any>();
    
    for (const msg of messages) {
      const otherUserId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
      
      if (!conversationMap.has(otherUserId)) {
        // Fetch other user's profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name, avatar_url')
          .eq('id', otherUserId)
          .single();

        conversationMap.set(otherUserId, {
          id: otherUserId,
          otherUserId,
          otherUserName: profile?.full_name || 'Unknown User',
          otherUserAvatar: profile?.avatar_url,
          lastMessage: msg.content,
          lastMessageTime: msg.created_at,
          unread: msg.receiver_id === user.id && !msg.is_read,
          booking: msg.bookings ? {
            id: msg.bookings.id,
            experience_name: msg.bookings.experiences?.name || 'Unknown Experience',
            booking_date: msg.bookings.booking_date,
            start_time: msg.bookings.start_time,
            end_time: msg.bookings.end_time,
            total_price: msg.bookings.total_price,
            status: msg.bookings.status,
            updated_at: msg.bookings.updated_at,
          } : undefined,
        });
      }
    }

    return Array.from(conversationMap.values());
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: fetchConversations,
    enabled: !!user,
  });

  // Set up real-time subscription
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('messages-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `sender_id=eq.${user.id}`,
        },
        () => refetch()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `receiver_id=eq.${user.id}`,
        },
        () => refetch()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, refetch]);

  useEffect(() => {
    if (data) setConversations(data);
  }, [data]);

  return { conversations, isLoading, refetch };
};

// Fetch all bookings between current user and another user
export const useUserBookings = (otherUserId: string | null) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['user-bookings', user?.id, otherUserId],
    queryFn: async (): Promise<BookingInfo[]> => {
      if (!user || !otherUserId) return [];
      
      // First check if current user is a buddy
      const { data: buddyProfile } = await supabase
        .from('buddy_profiles')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      
      let bookingsQuery;
      
      if (buddyProfile) {
        // Current user is a buddy, other user is tourist
        bookingsQuery = supabase
          .from('bookings')
          .select(`
            id,
            booking_date,
            start_time,
            end_time,
            total_price,
            status,
            updated_at,
            experiences (name)
          `)
          .eq('buddy_id', buddyProfile.id)
          .eq('tourist_id', otherUserId)
          .order('booking_date', { ascending: false });
      } else {
        // Current user is tourist, need to find buddy by other user id
        const { data: otherBuddyProfile } = await supabase
          .from('buddy_profiles')
          .select('id')
          .eq('user_id', otherUserId)
          .maybeSingle();
        
        if (!otherBuddyProfile) return [];
        
        bookingsQuery = supabase
          .from('bookings')
          .select(`
            id,
            booking_date,
            start_time,
            end_time,
            total_price,
            status,
            updated_at,
            experiences (name)
          `)
          .eq('tourist_id', user.id)
          .eq('buddy_id', otherBuddyProfile.id)
          .order('booking_date', { ascending: false });
      }
      
      const { data, error } = await bookingsQuery;
      if (error) throw error;
      
      return (data || []).map((b: any) => ({
        id: b.id,
        experience_name: b.experiences?.name || 'Unknown Experience',
        booking_date: b.booking_date,
        start_time: b.start_time,
        end_time: b.end_time,
        total_price: b.total_price,
        status: b.status,
        updated_at: b.updated_at,
      }));
    },
    enabled: !!user && !!otherUserId,
  });
};

export const useMessages = (otherUserId: string | null) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [messages, setMessages] = useState<Message[]>([]);

  const fetchMessages = async () => {
    if (!user || !otherUserId) return [];

    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        bookings (
          id,
          booking_date,
          start_time,
          end_time,
          total_price,
          status,
          updated_at,
          experiences (name)
        )
      `)
      .or(
        `and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`
      )
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data || [];
  };

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['messages', user?.id, otherUserId],
    queryFn: fetchMessages,
    enabled: !!user && !!otherUserId,
  });

  // Real-time subscription for this conversation
  useEffect(() => {
    if (!user || !otherUserId) return;

    const channel = supabase
      .channel(`conversation-${otherUserId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const newMsg = payload.new as Message;
          // Check if this message belongs to our conversation
          if (
            (newMsg.sender_id === user.id && newMsg.receiver_id === otherUserId) ||
            (newMsg.sender_id === otherUserId && newMsg.receiver_id === user.id)
          ) {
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
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, otherUserId]);

  useEffect(() => {
    if (data) setMessages(data);
  }, [data]);

  // Mark messages as read when opening conversation
  useEffect(() => {
    if (!user || !otherUserId) return;

    supabase
      .from('messages')
      .update({ is_read: true })
      .eq('sender_id', otherUserId)
      .eq('receiver_id', user.id)
      .then();
  }, [user, otherUserId]);

  const sendMessageMutation = useMutation({
    mutationFn: async ({ content, bookingId }: { content: string; bookingId?: string }) => {
      if (!user || !otherUserId) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          receiver_id: otherUserId,
          content,
          booking_id: bookingId || null,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  return {
    messages,
    isLoading,
    sendMessage: sendMessageMutation.mutate,
    isSending: sendMessageMutation.isPending,
  };
};
