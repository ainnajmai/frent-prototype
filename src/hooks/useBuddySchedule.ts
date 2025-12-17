import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface ScheduledBooking {
  id: string;
  touristName: string;
  touristAvatar: string | null;
  experience: string;
  date: Date;
  startTime: string;
  endTime: string;
  totalPrice: number;
  status: "pending" | "ongoing" | "completed" | "cancelled";
}

export function useBuddySchedule() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["buddy-schedule", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get buddy profile
      const { data: buddyProfile, error: profileError } = await supabase
        .from("buddy_profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profileError || !buddyProfile) return [];

      // Get all bookings for this buddy
      const { data: bookings, error: bookingsError } = await supabase
        .from("bookings")
        .select("*")
        .eq("buddy_id", buddyProfile.id)
        .order("booking_date", { ascending: true });

      if (bookingsError) throw bookingsError;
      if (!bookings || bookings.length === 0) return [];

      // Get tourist profiles
      const touristIds = bookings.map((b) => b.tourist_id);
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", touristIds);

      if (profilesError) throw profilesError;

      // Get experiences
      const experienceIds = bookings.map((b) => b.experience_id);
      const { data: experiences, error: expError } = await supabase
        .from("experiences")
        .select("id, name")
        .in("id", experienceIds);

      if (expError) throw expError;

      return bookings.map((booking) => {
        const profile = profiles?.find((p) => p.id === booking.tourist_id);
        const experience = experiences?.find((e) => e.id === booking.experience_id);

        return {
          id: booking.id,
          touristName: profile?.full_name || "Unknown",
          touristAvatar: profile?.avatar_url,
          experience: experience?.name || "Unknown Experience",
          date: new Date(booking.booking_date),
          startTime: booking.start_time,
          endTime: booking.end_time,
          totalPrice: Number(booking.total_price),
          status: booking.status,
        } as ScheduledBooking;
      });
    },
    enabled: !!user?.id,
  });
}
