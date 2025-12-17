import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface BuddyStats {
  totalEarnings: number;
  completedSessions: number;
  rating: number;
  averagePerSession: number;
}

export interface RecentPayment {
  id: string;
  touristName: string;
  amount: number;
  date: string;
  experience: string;
}

export function useBuddyStats() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["buddy-stats", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;

      // Get buddy profile
      const { data: buddyProfile, error: profileError } = await supabase
        .from("buddy_profiles")
        .select("id, rating, total_sessions")
        .eq("user_id", user.id)
        .single();

      if (profileError || !buddyProfile) {
        return {
          totalEarnings: 0,
          completedSessions: 0,
          rating: 0,
          averagePerSession: 0,
        } as BuddyStats;
      }

      // Get completed bookings
      const { data: bookings, error: bookingsError } = await supabase
        .from("bookings")
        .select("total_price")
        .eq("buddy_id", buddyProfile.id)
        .eq("status", "completed");

      if (bookingsError) throw bookingsError;

      const totalEarnings = bookings?.reduce((sum, b) => sum + Number(b.total_price), 0) || 0;
      const completedSessions = bookings?.length || 0;
      const averagePerSession = completedSessions > 0 ? totalEarnings / completedSessions : 0;

      return {
        totalEarnings,
        completedSessions,
        rating: buddyProfile.rating || 0,
        averagePerSession: Math.round(averagePerSession),
      } as BuddyStats;
    },
    enabled: !!user?.id,
  });
}

export function useRecentPayments() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["recent-payments", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get buddy profile
      const { data: buddyProfile, error: profileError } = await supabase
        .from("buddy_profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profileError || !buddyProfile) return [];

      // Get completed bookings
      const { data: bookings, error: bookingsError } = await supabase
        .from("bookings")
        .select("id, total_price, created_at, experience_id, tourist_id")
        .eq("buddy_id", buddyProfile.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false })
        .limit(5);

      if (bookingsError) throw bookingsError;
      if (!bookings || bookings.length === 0) return [];

      // Get tourist profiles
      const touristIds = bookings.map((b) => b.tourist_id);
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name")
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
        const date = new Date(booking.created_at);
        const now = new Date();
        const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
        
        let dateStr = "";
        if (diffDays === 0) {
          dateStr = `Today, ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
        } else if (diffDays === 1) {
          dateStr = `Yesterday, ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
        } else {
          dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        }

        return {
          id: booking.id,
          touristName: profile?.full_name || "Unknown",
          amount: Number(booking.total_price),
          date: dateStr,
          experience: experience?.name || "Unknown Experience",
        } as RecentPayment;
      });
    },
    enabled: !!user?.id,
  });
}

export function useWeeklyRevenue() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["weekly-revenue", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get buddy profile
      const { data: buddyProfile, error: profileError } = await supabase
        .from("buddy_profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profileError || !buddyProfile) {
        return [
          { day: "Mon", revenue: 0 },
          { day: "Tue", revenue: 0 },
          { day: "Wed", revenue: 0 },
          { day: "Thu", revenue: 0 },
          { day: "Fri", revenue: 0 },
          { day: "Sat", revenue: 0 },
          { day: "Sun", revenue: 0 },
        ];
      }

      // Get bookings from the last 7 days
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);

      const { data: bookings, error: bookingsError } = await supabase
        .from("bookings")
        .select("total_price, booking_date")
        .eq("buddy_id", buddyProfile.id)
        .eq("status", "completed")
        .gte("booking_date", weekAgo.toISOString().split("T")[0]);

      if (bookingsError) throw bookingsError;

      // Group by day
      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const revenueByDay: Record<string, number> = {};
      dayNames.forEach((day) => (revenueByDay[day] = 0));

      bookings?.forEach((booking) => {
        const date = new Date(booking.booking_date);
        const dayName = dayNames[date.getDay()];
        revenueByDay[dayName] += Number(booking.total_price);
      });

      return [
        { day: "Mon", revenue: revenueByDay["Mon"] },
        { day: "Tue", revenue: revenueByDay["Tue"] },
        { day: "Wed", revenue: revenueByDay["Wed"] },
        { day: "Thu", revenue: revenueByDay["Thu"] },
        { day: "Fri", revenue: revenueByDay["Fri"] },
        { day: "Sat", revenue: revenueByDay["Sat"] },
        { day: "Sun", revenue: revenueByDay["Sun"] },
      ];
    },
    enabled: !!user?.id,
  });
}
