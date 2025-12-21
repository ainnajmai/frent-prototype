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
  touristAvatar: string | null;
  amount: number;
  date: string;
  experience: string;
  type: "payout" | "cancellation_fee";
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

      // Get completed bookings count for sessions
      const { data: bookings, error: bookingsError } = await supabase
        .from("bookings")
        .select("id")
        .eq("buddy_id", buddyProfile.id)
        .eq("status", "completed");

      if (bookingsError) throw bookingsError;

      // Get all earnings from transaction history (payouts + cancellation fees)
      const { data: transactions, error: transError } = await supabase
        .from("transaction_history")
        .select("transaction_type, amount")
        .eq("user_id", user.id)
        .in("transaction_type", ["payout", "cancellation_fee"]);

      if (transError) throw transError;

      const totalEarnings = transactions?.reduce((sum, t) => sum + Number(t.amount), 0) || 0;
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

      // Get recent transactions for buddy (payouts and cancellation fees)
      const { data: transactions, error: transError } = await supabase
        .from("transaction_history")
        .select("*, bookings!inner(tourist_id, experience_id)")
        .eq("user_id", user.id)
        .in("transaction_type", ["payout", "cancellation_fee"])
        .order("created_at", { ascending: false })
        .limit(10);

      if (transError) throw transError;
      if (!transactions || transactions.length === 0) return [];

      // Get unique tourist and experience IDs
      const touristIds = [...new Set(transactions.map((t) => t.bookings?.tourist_id).filter(Boolean))];
      const experienceIds = [...new Set(transactions.map((t) => t.bookings?.experience_id).filter(Boolean))];

      // Get tourist profiles
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", touristIds);

      // Get experiences
      const { data: experiences } = await supabase
        .from("experiences")
        .select("id, name")
        .in("id", experienceIds);

      return transactions.map((transaction) => {
        const profile = profiles?.find((p) => p.id === transaction.bookings?.tourist_id);
        const experience = experiences?.find((e) => e.id === transaction.bookings?.experience_id);
        const date = new Date(transaction.created_at);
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
          id: transaction.id,
          touristName: profile?.full_name || "Unknown",
          touristAvatar: profile?.avatar_url || null,
          amount: Number(transaction.amount),
          date: dateStr,
          experience: experience?.name || "Booking",
          type: transaction.transaction_type as "payout" | "cancellation_fee",
        } as RecentPayment;
      });
    },
    enabled: !!user?.id,
  });
}

export function useWeeklyRevenue(weekOffset: number = 0) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["weekly-revenue", user?.id, weekOffset],
    queryFn: async () => {
      if (!user?.id) return [];

      // Generate 7 days for the selected week
      const today = new Date();
      const weekStart = new Date(today);
      weekStart.setDate(weekStart.getDate() - (weekOffset * 7));
      
      const last7Days: { day: string; date: string; revenue: number }[] = [];
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(weekStart);
        date.setDate(date.getDate() - i);
        const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
        const dateStr = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        last7Days.push({ 
          day: `${dayName} ${dateStr}`, 
          date: date.toISOString().split("T")[0],
          revenue: 0 
        });
      }

      // Get date range for the week
      const weekEnd = new Date(weekStart);
      const weekAgo = new Date(weekStart);
      weekAgo.setDate(weekAgo.getDate() - 7);

      // Get all earnings from transaction history (payouts + cancellation fees) for this week
      const { data: transactions, error: transError } = await supabase
        .from("transaction_history")
        .select("amount, created_at, transaction_type")
        .eq("user_id", user.id)
        .in("transaction_type", ["payout", "cancellation_fee"])
        .gte("created_at", weekAgo.toISOString())
        .lte("created_at", weekEnd.toISOString());

      if (transError) throw transError;

      // Add revenue to matching days
      transactions?.forEach((transaction) => {
        const transDate = new Date(transaction.created_at).toISOString().split("T")[0];
        const dayEntry = last7Days.find((d) => d.date === transDate);
        if (dayEntry) {
          dayEntry.revenue += Number(transaction.amount);
        }
      });

      return last7Days;
    },
    enabled: !!user?.id,
  });
}
