import type { TablesUpdate } from "@/integrations/supabase/types";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface Booking {
  id: string;
  tourist_id: string;
  buddy_id: string;
  experience_id: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: "pending" | "ongoing" | "completed" | "cancelled";
  total_price: number;
  selected_addons: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
  experience?: {
    name: string;
    description: string | null;
    image_url: string | null;
  };
  buddy_profile?: {
    id: string;
    user_id: string;
    rating: number;
    profile?: {
      full_name: string | null;
      avatar_url: string | null;
    };
  };
  tourist_profile?: {
    full_name: string | null;
    avatar_url: string | null;
  };
}

export const useTouristBookings = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["tourist-bookings", user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Fetch bookings
      const { data: bookings, error: bookingError } = await supabase
        .from("bookings")
        .select("*")
        .eq("tourist_id", user.id)
        .order("created_at", { ascending: false });

      if (bookingError) throw bookingError;
      if (!bookings || bookings.length === 0) return [];

      // Fetch experiences
      const experienceIds = [...new Set(bookings.map((b) => b.experience_id))];
      const { data: experiences } = await supabase
        .from("experiences")
        .select("id, name, description, image_url")
        .in("id", experienceIds);

      // Fetch buddy profiles
      const buddyIds = [...new Set(bookings.map((b) => b.buddy_id))];
      const { data: buddyProfiles } = await supabase
        .from("buddy_profiles")
        .select("id, user_id, rating")
        .in("id", buddyIds);

      // Fetch profiles for buddies
      const buddyUserIds = buddyProfiles?.map((bp) => bp.user_id) || [];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", buddyUserIds);

      // Fetch reviews for these bookings
      const bookingIds = bookings.map((b) => b.id);
      const { data: reviews } = await supabase
        .from("reviews")
        .select("*")
        .in("booking_id", bookingIds);

      // Fetch all addons to get names for selected_addons
      const allAddonIds = bookings.flatMap((b) => b.selected_addons || []).filter(Boolean);
      let addonsData: any[] = [];
      if (allAddonIds.length > 0) {
        const { data: addons } = await supabase
          .from("buddy_addons")
          .select("id, name, price, description")
          .in("id", allAddonIds);
        addonsData = addons || [];
      }
      const addonMap = new Map(addonsData.map((a) => [a.id, a]));

      // Create lookup maps
      const experienceMap = new Map(experiences?.map((e) => [e.id, e]) || []);
      const buddyMap = new Map(buddyProfiles?.map((bp) => [bp.id, bp]) || []);
      const profileMap = new Map(profiles?.map((p) => [p.id, p]) || []);
      const reviewMap = new Map(reviews?.map((r) => [r.booking_id, r]) || []);

      return bookings.map((b) => {
        const buddy = buddyMap.get(b.buddy_id);
        const review = reviewMap.get(b.id);
        const selectedAddonDetails = (b.selected_addons || [])
          .map((id: string) => addonMap.get(id))
          .filter(Boolean);
        return {
          ...b,
          experience: experienceMap.get(b.experience_id),
          buddy_profile: buddy
            ? {
                ...buddy,
                profile: profileMap.get(buddy.user_id),
              }
            : undefined,
          reviews: review ? [review] : [],
          addons: selectedAddonDetails,
        };
      }) as Booking[];
    },
    enabled: !!user,
  });
};

export const useBuddyBookings = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["buddy-bookings", user?.id],
    queryFn: async () => {
      if (!user) return [];

      // First get buddy profile
      const { data: buddyProfile } = await supabase
        .from("buddy_profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!buddyProfile) return [];

      // Fetch bookings
      const { data: bookings, error: bookingError } = await supabase
        .from("bookings")
        .select("*")
        .eq("buddy_id", buddyProfile.id)
        .order("created_at", { ascending: false });

      if (bookingError) throw bookingError;
      if (!bookings || bookings.length === 0) return [];

      // Fetch experiences
      const experienceIds = [...new Set(bookings.map((b) => b.experience_id))];
      const { data: experiences } = await supabase
        .from("experiences")
        .select("id, name, description, image_url")
        .in("id", experienceIds);

      // Fetch tourist profiles
      const touristIds = [...new Set(bookings.map((b) => b.tourist_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", touristIds);

      // Fetch all addons to get names for selected_addons
      const allAddonIds = bookings.flatMap((b) => b.selected_addons || []).filter(Boolean);
      let addonMap = new Map<string, string>();
      if (allAddonIds.length > 0) {
        const { data: addons } = await supabase
          .from("buddy_addons")
          .select("id, name")
          .in("id", allAddonIds);
        
        if (addons) {
          addonMap = new Map(addons.map((a) => [a.id, a.name]));
        }
      }

      // Create lookup maps
      const experienceMap = new Map(experiences?.map((e) => [e.id, e]) || []);
      const profileMap = new Map(profiles?.map((p) => [p.id, p]) || []);

      return bookings.map((b) => ({
        ...b,
        experience: experienceMap.get(b.experience_id),
        tourist_profile: profileMap.get(b.tourist_id),
        addon_names: Object.fromEntries(
          (b.selected_addons || []).map((id: string) => [id, addonMap.get(id) || "Add-on"])
        ),
      })) as Booking[];
    },
    enabled: !!user,
  });
};

export const useCreateBooking = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (booking: {
      buddy_id: string;
      experience_id: string;
      booking_date: string;
      start_time: string;
      end_time: string;
      total_price: number;
      selected_addons?: string[];
      pax_count?: number;
      addon_quantities?: Record<string, number>;
      notes?: string;
    }) => {
      if (!user) throw new Error("User not authenticated");

      const { data, error } = await supabase
        .from("bookings")
        .insert({
          buddy_id: booking.buddy_id,
          experience_id: booking.experience_id,
          booking_date: booking.booking_date,
          start_time: booking.start_time,
          end_time: booking.end_time,
          total_price: booking.total_price,
          selected_addons: booking.selected_addons || [],
          pax_count: booking.pax_count || 1,
          addon_quantities: booking.addon_quantities || {},
          notes: booking.notes || null,
          tourist_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tourist-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["buddy-bookings"] });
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
      status: "pending" | "ongoing" | "completed" | "cancelled";
    }) => {
      // Build update object - include completed_at when status is 'completed'
      const updateData: TablesUpdate<"bookings"> = { status };
      if (status === "completed") {
        updateData.completed_at = new Date().toISOString();
      }

      const { data, error } = await supabase
        .from("bookings")
        .update(updateData)
        .eq("id", bookingId)
        .select()
        .single();

      if (error) throw error;

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tourist-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["buddy-bookings"] });
    },
  });
};

export const useUpdateBooking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      bookingId,
      booking_date,
      start_time,
      end_time,
      selected_addons,
      total_price,
    }: {
      bookingId: string;
      booking_date?: string;
      start_time?: string;
      end_time?: string;
      selected_addons?: string[];
      total_price?: number;
    }) => {
      const updateData: TablesUpdate<"bookings"> = {};
      if (booking_date) updateData.booking_date = booking_date;
      if (start_time) updateData.start_time = start_time;
      if (end_time) updateData.end_time = end_time;
      if (selected_addons) updateData.selected_addons = selected_addons;
      if (total_price) updateData.total_price = total_price;

      const { data, error } = await supabase
        .from("bookings")
        .update(updateData)
        .eq("id", bookingId)
        .select()
        .single();

      if (error) throw error;

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tourist-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["buddy-bookings"] });
    },
  });
};
