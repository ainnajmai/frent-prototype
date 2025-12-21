import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Platform fee percentage for completed bookings (10%)
export const PLATFORM_FEE_PERCENT = 0.10;

// Cancellation fee percentages (when cancelled ≤24 hours before trip)
export const CANCELLATION_TOTAL_FEE_PERCENT = 0.30; // 30% cancellation fee
export const CANCELLATION_BUDDY_PERCENT = 0.20; // 20% goes to buddy
export const CANCELLATION_PLATFORM_PERCENT = 0.10; // 10% goes to platform
export const REFUND_PERCENT_LATE = 0.70; // 70% refund to tourist (late cancellation)
export const REFUND_PERCENT_EARLY = 1.0; // 100% refund (early cancellation, >24 hours)

export interface PaymentIntent {
  id: string;
  booking_id: string;
  tourist_id: string;
  amount: number;
  payment_method: string;
  payment_details: Record<string, any>;
  status: "pending" | "authorized" | "charged" | "in_escrow" | "released" | "refunded" | "partially_refunded";
  created_at: string;
  updated_at: string;
  charged_at: string | null;
}

export interface EscrowTransaction {
  id: string;
  booking_id: string;
  payment_intent_id: string;
  amount: number;
  platform_fee: number;
  buddy_payout: number;
  status: "pending" | "authorized" | "charged" | "in_escrow" | "released" | "refunded" | "partially_refunded";
  released_at: string | null;
  created_at: string;
  updated_at: string;
}

// Get payment intent for a booking
export const usePaymentIntent = (bookingId: string | null) => {
  return useQuery({
    queryKey: ["payment-intent", bookingId],
    queryFn: async () => {
      if (!bookingId) return null;
      
      const { data, error } = await supabase
        .from("payment_intents")
        .select("*")
        .eq("booking_id", bookingId)
        .maybeSingle();

      if (error) throw error;
      return data as PaymentIntent | null;
    },
    enabled: !!bookingId,
  });
};

// Create payment intent (authorization before charge)
export const useCreatePaymentIntent = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      booking_id,
      amount,
      payment_method,
      payment_details = {},
    }: {
      booking_id: string;
      amount: number;
      payment_method: string;
      payment_details?: Record<string, any>;
    }) => {
      if (!user) throw new Error("User not authenticated");

      const { data, error } = await supabase
        .from("payment_intents")
        .insert({
          booking_id,
          tourist_id: user.id,
          amount,
          payment_method,
          payment_details,
          status: "authorized",
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["payment-intent", variables.booking_id] });
    },
  });
};

// Charge tourist and create escrow (called when buddy accepts)
export const useChargeAndCreateEscrow = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ bookingId }: { bookingId: string }) => {
      // Get payment intent
      const { data: paymentIntent, error: piError } = await supabase
        .from("payment_intents")
        .select("*")
        .eq("booking_id", bookingId)
        .maybeSingle();

      // Get booking details for amount
      const { data: booking, error: bookingError } = await supabase
        .from("bookings")
        .select("total_price, tourist_id")
        .eq("id", bookingId)
        .single();

      if (bookingError || !booking) {
        throw new Error("Booking not found");
      }

      // If no payment intent exists, this is a legacy booking - skip escrow flow
      if (!paymentIntent) {
        console.log("No payment intent found - legacy booking, skipping escrow");
        return { paymentIntent: null, escrow: null, isLegacy: true };
      }

      // Simulate charging the tourist
      const { error: chargeError } = await supabase
        .from("payment_intents")
        .update({
          status: "charged",
          charged_at: new Date().toISOString(),
        })
        .eq("id", paymentIntent.id);

      if (chargeError) throw chargeError;

      // Calculate platform fee and buddy payout
      const platformFee = Number(paymentIntent.amount) * PLATFORM_FEE_PERCENT;
      const buddyPayout = Number(paymentIntent.amount) - platformFee;

      // Create escrow transaction
      const { data: escrow, error: escrowError } = await supabase
        .from("escrow_transactions")
        .insert({
          booking_id: bookingId,
          payment_intent_id: paymentIntent.id,
          amount: paymentIntent.amount,
          platform_fee: platformFee,
          buddy_payout: buddyPayout,
          status: "in_escrow",
        })
        .select()
        .single();

      if (escrowError) throw escrowError;

      // Record transaction
      await supabase.from("transaction_history").insert({
        booking_id: bookingId,
        user_id: paymentIntent.tourist_id,
        transaction_type: "charge",
        amount: paymentIntent.amount,
        description: "Payment charged and held in escrow",
      });

      return { paymentIntent, escrow, isLegacy: false };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["payment-intent", variables.bookingId] });
      queryClient.invalidateQueries({ queryKey: ["escrow", variables.bookingId] });
    },
  });
};

// Release escrow (called when booking is completed)
export const useReleaseEscrow = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ bookingId, buddyUserId }: { bookingId: string; buddyUserId: string }) => {
      // Get escrow transaction
      const { data: escrow, error: escrowError } = await supabase
        .from("escrow_transactions")
        .select("*")
        .eq("booking_id", bookingId)
        .maybeSingle();

      // Legacy bookings may not have escrow - skip escrow release
      if (!escrow) {
        console.log("No escrow found - legacy booking, skipping escrow release");
        return { isLegacy: true };
      }

      // Update escrow to released
      const { error: releaseError } = await supabase
        .from("escrow_transactions")
        .update({
          status: "released",
          released_at: new Date().toISOString(),
        })
        .eq("id", escrow.id);

      if (releaseError) throw releaseError;

      // Update payment intent
      await supabase
        .from("payment_intents")
        .update({ status: "released" })
        .eq("id", escrow.payment_intent_id);

      // Record payout transaction
      await supabase.from("transaction_history").insert({
        booking_id: bookingId,
        user_id: buddyUserId,
        transaction_type: "payout",
        amount: escrow.buddy_payout,
        description: `Payout released to buddy (${(1 - PLATFORM_FEE_PERCENT) * 100}% of booking)`,
      });

      // Record platform fee
      await supabase.from("transaction_history").insert({
        booking_id: bookingId,
        user_id: buddyUserId,
        transaction_type: "platform_fee",
        amount: escrow.platform_fee,
        description: `Platform service fee (${PLATFORM_FEE_PERCENT * 100}%)`,
      });

      return escrow;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["escrow", variables.bookingId] });
      queryClient.invalidateQueries({ queryKey: ["buddy-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["tourist-bookings"] });
    },
  });
};

// Process refund with proper cancellation fee split
export const useProcessRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      bookingId,
      refundType,
      buddyUserId,
    }: {
      bookingId: string;
      refundType: "full" | "partial" | "none";
      buddyUserId?: string;
    }) => {
      // Get payment intent
      const { data: paymentIntent, error: piError } = await supabase
        .from("payment_intents")
        .select("*")
        .eq("booking_id", bookingId)
        .maybeSingle();

      if (piError) throw piError;

      // If no payment intent or not charged yet, just return (no charge = no refund needed)
      if (!paymentIntent || paymentIntent.status === "pending" || paymentIntent.status === "authorized") {
        // Just update status to cancelled
        await supabase
          .from("payment_intents")
          .update({ status: "refunded" })
          .eq("booking_id", bookingId);
        return { refundAmount: 0, buddyCancellationFee: 0, platformCancellationFee: 0 };
      }

      let refundAmount = 0;
      let buddyCancellationFee = 0;
      let platformCancellationFee = 0;
      let newStatus: "refunded" | "partially_refunded" = "refunded";

      if (refundType === "full") {
        // Early cancellation (>24 hours before trip) - 100% refund
        refundAmount = paymentIntent.amount;
        newStatus = "refunded";
      } else if (refundType === "partial") {
        // Late cancellation (≤24 hours before trip)
        // 70% refund to tourist, 20% to buddy, 10% to platform
        refundAmount = paymentIntent.amount * REFUND_PERCENT_LATE;
        buddyCancellationFee = paymentIntent.amount * CANCELLATION_BUDDY_PERCENT;
        platformCancellationFee = paymentIntent.amount * CANCELLATION_PLATFORM_PERCENT;
        newStatus = "partially_refunded";
      }

      // Update payment intent
      await supabase
        .from("payment_intents")
        .update({ status: newStatus })
        .eq("id", paymentIntent.id);

      // Update escrow if exists
      await supabase
        .from("escrow_transactions")
        .update({ status: newStatus })
        .eq("booking_id", bookingId);

      // Record refund transaction for tourist
      if (refundAmount > 0) {
        await supabase.from("transaction_history").insert({
          booking_id: bookingId,
          user_id: paymentIntent.tourist_id,
          transaction_type: refundType === "full" ? "refund" : "partial_refund",
          amount: refundAmount,
          description: refundType === "full" 
            ? "Full refund processed - cancellation more than 24 hours before trip" 
            : `Partial refund (${REFUND_PERCENT_LATE * 100}%) - cancellation within 24 hours of trip`,
        });
      }

      // Record cancellation fee for buddy (20% of booking)
      if (buddyCancellationFee > 0 && buddyUserId) {
        await supabase.from("transaction_history").insert({
          booking_id: bookingId,
          user_id: buddyUserId,
          transaction_type: "cancellation_fee",
          amount: buddyCancellationFee,
          description: `Cancellation fee received (${CANCELLATION_BUDDY_PERCENT * 100}% of booking)`,
        });
      }

      // Record platform cancellation fee (10% of booking)
      if (platformCancellationFee > 0) {
        await supabase.from("transaction_history").insert({
          booking_id: bookingId,
          user_id: paymentIntent.tourist_id, // Record under tourist for tracking
          transaction_type: "platform_fee",
          amount: platformCancellationFee,
          description: `Platform cancellation fee (${CANCELLATION_PLATFORM_PERCENT * 100}% of booking)`,
        });
      }

      return { refundAmount, buddyCancellationFee, platformCancellationFee, refundType };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["payment-intent", variables.bookingId] });
      queryClient.invalidateQueries({ queryKey: ["escrow", variables.bookingId] });
      queryClient.invalidateQueries({ queryKey: ["buddy-transaction-history"] });
      queryClient.invalidateQueries({ queryKey: ["buddy-net-income"] });
      queryClient.invalidateQueries({ queryKey: ["recent-payments"] });
    },
  });
};

// Get escrow for a booking
export const useEscrow = (bookingId: string | null) => {
  return useQuery({
    queryKey: ["escrow", bookingId],
    queryFn: async () => {
      if (!bookingId) return null;

      const { data, error } = await supabase
        .from("escrow_transactions")
        .select("*")
        .eq("booking_id", bookingId)
        .maybeSingle();

      if (error) throw error;
      return data as EscrowTransaction | null;
    },
    enabled: !!bookingId,
  });
};
