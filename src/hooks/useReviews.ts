import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Review {
  id: string;
  booking_id: string;
  tourist_id: string;
  buddy_id: string;
  trip_rating: number;
  buddy_rating: number;
  comment: string | null;
  buddy_reply: string | null;
  buddy_replied_at: string | null;
  created_at: string;
  booking?: {
    booking_date: string;
    experience?: {
      name: string;
    };
  };
  tourist_profile?: {
    full_name: string | null;
    avatar_url: string | null;
  };
}

export const useBuddyReviews = (buddyId: string | undefined) => {
  return useQuery({
    queryKey: ["buddy-reviews", buddyId],
    queryFn: async () => {
      if (!buddyId) return [];

      // Fetch reviews
      const { data: reviews, error: reviewError } = await supabase
        .from("reviews")
        .select("*")
        .eq("buddy_id", buddyId)
        .order("created_at", { ascending: false });

      if (reviewError) throw reviewError;
      if (!reviews || reviews.length === 0) return [];

      // Fetch bookings
      const bookingIds = [...new Set(reviews.map((r) => r.booking_id))];
      const { data: bookings } = await supabase
        .from("bookings")
        .select("id, booking_date, experience_id")
        .in("id", bookingIds);

      // Fetch experiences
      const experienceIds = [...new Set(bookings?.map((b) => b.experience_id) || [])];
      const { data: experiences } = await supabase
        .from("experiences")
        .select("id, name")
        .in("id", experienceIds);

      // Fetch tourist profiles
      const touristIds = [...new Set(reviews.map((r) => r.tourist_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", touristIds);

      // Create lookup maps
      const bookingMap = new Map(bookings?.map((b) => [b.id, b]) || []);
      const experienceMap = new Map(experiences?.map((e) => [e.id, e]) || []);
      const profileMap = new Map(profiles?.map((p) => [p.id, p]) || []);

      return reviews.map((r) => {
        const booking = bookingMap.get(r.booking_id);
        return {
          ...r,
          booking: booking
            ? {
                booking_date: booking.booking_date,
                experience: experienceMap.get(booking.experience_id),
              }
            : undefined,
          tourist_profile: profileMap.get(r.tourist_id),
        };
      }) as Review[];
    },
    enabled: !!buddyId,
  });
};

export const useCreateReview = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (review: {
      booking_id: string;
      buddy_id: string;
      trip_rating: number;
      buddy_rating: number;
      comment?: string;
    }) => {
      if (!user) throw new Error("User not authenticated");

      const { data, error } = await supabase
        .from("reviews")
        .insert({
          ...review,
          tourist_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      return data;
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["buddy-reviews", variables.buddy_id] });
      queryClient.invalidateQueries({ queryKey: ["tourist-bookings"] });
      return data;
    },
  });
};

export const useUpdateReview = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (review: {
      review_id: string;
      buddy_id: string;
      trip_rating: number;
      buddy_rating: number;
      comment?: string;
    }) => {
      const { data, error } = await supabase
        .from("reviews")
        .update({
          trip_rating: review.trip_rating,
          buddy_rating: review.buddy_rating,
          comment: review.comment || null,
        })
        .eq("id", review.review_id)
        .select()
        .single();

      if (error) throw error;

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["buddy-reviews", variables.buddy_id] });
      queryClient.invalidateQueries({ queryKey: ["tourist-bookings"] });
    },
  });
};

export const useBuddyReplyToReview = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reviewId,
      buddyId,
      reply,
    }: {
      reviewId: string;
      buddyId: string;
      reply: string;
    }) => {
      const { data, error } = await supabase
        .from("reviews")
        .update({
          buddy_reply: reply,
          buddy_replied_at: new Date().toISOString(),
        })
        .eq("id", reviewId)
        .select()
        .single();

      if (error) throw error;

      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["buddy-reviews", variables.buddyId] });
    },
  });
};
