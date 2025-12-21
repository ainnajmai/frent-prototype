import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface BuddyTransaction {
  id: string;
  type: "charge" | "refund" | "partial_refund" | "payout" | "platform_fee" | "penalty" | "cancellation_fee";
  amount: number;
  description: string | null;
  createdAt: string;
  bookingId: string;
  touristName: string | null;
  experienceName: string | null;
}

export interface BuddyNetIncome {
  grossEarnings: number;
  platformFees: number;
  refunds: number;
  penalties: number;
  cancellationFees: number;
  netIncome: number;
}

export function useBuddyTransactionHistory(limit: number = 10) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["buddy-transaction-history", user?.id, limit],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get buddy profile
      const { data: buddyProfile, error: profileError } = await supabase
        .from("buddy_profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profileError || !buddyProfile) return [];

      // Get transactions for this buddy - only for bookings where they are the buddy
      const { data: transactions, error: transError } = await supabase
        .from("transaction_history")
        .select("*, bookings!inner(tourist_id, experience_id, buddy_id)")
        .eq("user_id", user.id)
        .eq("bookings.buddy_id", buddyProfile.id)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (transError) throw transError;
      if (!transactions || transactions.length === 0) return [];

      // Get unique tourist and experience IDs
      const touristIds = [...new Set(transactions.map((t) => t.bookings?.tourist_id).filter(Boolean))];
      const experienceIds = [...new Set(transactions.map((t) => t.bookings?.experience_id).filter(Boolean))];

      // Fetch tourist profiles
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", touristIds);

      // Fetch experiences
      const { data: experiences } = await supabase
        .from("experiences")
        .select("id, name")
        .in("id", experienceIds);

      return transactions.map((t) => {
        const profile = profiles?.find((p) => p.id === t.bookings?.tourist_id);
        const experience = experiences?.find((e) => e.id === t.bookings?.experience_id);

        return {
          id: t.id,
          type: t.transaction_type,
          amount: Number(t.amount),
          description: t.description,
          createdAt: t.created_at,
          bookingId: t.booking_id,
          touristName: profile?.full_name || null,
          experienceName: experience?.name || null,
        } as BuddyTransaction;
      });
    },
    enabled: !!user?.id,
  });
}

export function useBuddyNetIncome() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["buddy-net-income", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;

      // Get buddy profile
      const { data: buddyProfile, error: profileError } = await supabase
        .from("buddy_profiles")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (profileError || !buddyProfile) {
        return {
          grossEarnings: 0,
          platformFees: 0,
          refunds: 0,
          penalties: 0,
          cancellationFees: 0,
          netIncome: 0,
        } as BuddyNetIncome;
      }

      // Get all transactions for this buddy - only for bookings where they are the buddy
      const { data: transactions, error } = await supabase
        .from("transaction_history")
        .select("transaction_type, amount, bookings!inner(buddy_id)")
        .eq("user_id", user.id)
        .eq("bookings.buddy_id", buddyProfile.id);

      if (error) throw error;
      if (!transactions || transactions.length === 0) {
        return {
          grossEarnings: 0,
          platformFees: 0,
          refunds: 0,
          penalties: 0,
          cancellationFees: 0,
          netIncome: 0,
        } as BuddyNetIncome;
      }

      let grossEarnings = 0;
      let platformFees = 0;
      let refunds = 0;
      let penalties = 0;
      let cancellationFees = 0;

      transactions.forEach((t) => {
        const amount = Number(t.amount);
        switch (t.transaction_type) {
          case "payout":
            // Payout is the net after platform fee. Gross = payout / 0.9
            grossEarnings += Math.round((amount / 0.9) * 100) / 100;
            break;
          case "cancellation_fee":
            cancellationFees += amount;
            break;
          case "platform_fee":
            platformFees += amount;
            break;
          case "refund":
          case "partial_refund":
            refunds += amount;
            break;
          case "penalty":
            penalties += amount;
            break;
        }
      });

      const netIncome = grossEarnings + cancellationFees - platformFees - refunds - penalties;

      return {
        grossEarnings,
        platformFees,
        refunds,
        penalties,
        cancellationFees,
        netIncome,
      } as BuddyNetIncome;
    },
    enabled: !!user?.id,
  });
}
