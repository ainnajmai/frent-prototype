import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// Platform fee percentage (10%)
export const PLATFORM_FEE_PERCENT = 0.10;
// Refund percentage when tourist cancels after acceptance (70%)
export const POST_ACCEPTANCE_REFUND_PERCENT = 0.70;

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

      let finalPaymentIntent = paymentIntent;

      // If no payment intent exists, create one (for bookings created without payment flow)
      if (!paymentIntent) {
        const { data: newPaymentIntent, error: createError } = await supabase
          .from("payment_intents")
          .insert({
            booking_id: bookingId,
            tourist_id: booking.tourist_id,
            amount: booking.total_price,
            payment_method: "card",
            status: "authorized",
          })
          .select()
          .single();

        if (createError || !newPaymentIntent) {
          throw new Error("Failed to create payment intent");
        }
        finalPaymentIntent = newPaymentIntent;
      }

      // Simulate charging the tourist
      const { error: chargeError } = await supabase
        .from("payment_intents")
        .update({
          status: "charged",
          charged_at: new Date().toISOString(),
        })
        .eq("id", finalPaymentIntent.id);

      if (chargeError) throw chargeError;

      // Calculate platform fee and buddy payout
      const platformFee = Number(finalPaymentIntent.amount) * PLATFORM_FEE_PERCENT;
      const buddyPayout = Number(finalPaymentIntent.amount) - platformFee;

      // Create escrow transaction
      const { data: escrow, error: escrowError } = await supabase
        .from("escrow_transactions")
        .insert({
          booking_id: bookingId,
          payment_intent_id: finalPaymentIntent.id,
          amount: finalPaymentIntent.amount,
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
        user_id: finalPaymentIntent.tourist_id,
        transaction_type: "charge",
        amount: finalPaymentIntent.amount,
        description: "Payment charged and held in escrow",
      });

      return { paymentIntent: finalPaymentIntent, escrow };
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
        .single();

      if (escrowError || !escrow) {
        throw new Error("Escrow transaction not found");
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

// Process refund
export const useProcessRefund = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      bookingId,
      refundType,
    }: {
      bookingId: string;
      refundType: "full" | "partial" | "none";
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
        return { refundAmount: 0 };
      }

      let refundAmount = 0;
      let newStatus: "refunded" | "partially_refunded" = "refunded";

      if (refundType === "full") {
        refundAmount = paymentIntent.amount;
        newStatus = "refunded";
      } else if (refundType === "partial") {
        refundAmount = paymentIntent.amount * POST_ACCEPTANCE_REFUND_PERCENT;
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

      // Record refund transaction
      if (refundAmount > 0) {
        await supabase.from("transaction_history").insert({
          booking_id: bookingId,
          user_id: paymentIntent.tourist_id,
          transaction_type: refundType === "full" ? "refund" : "partial_refund",
          amount: refundAmount,
          description: refundType === "full" 
            ? "Full refund processed" 
            : `Partial refund (${POST_ACCEPTANCE_REFUND_PERCENT * 100}%) - cancellation after acceptance`,
        });
      }

      return { refundAmount, refundType };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["payment-intent", variables.bookingId] });
      queryClient.invalidateQueries({ queryKey: ["escrow", variables.bookingId] });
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
