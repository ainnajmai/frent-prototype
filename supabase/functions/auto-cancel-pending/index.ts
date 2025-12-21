import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log("Starting auto-cancel pending bookings job...");

    // Get current timestamp in Sabah, Malaysia timezone (UTC+8)
    const now = new Date();
    const sabahOffset = 8 * 60 * 60 * 1000; // 8 hours in milliseconds
    const sabahNow = new Date(now.getTime() + sabahOffset);
    
    console.log(`Current UTC time: ${now.toISOString()}`);
    console.log(`Current Sabah time (approx): ${sabahNow.toISOString()}`);

    // Find pending bookings
    const { data: pendingBookings, error: fetchError } = await supabase
      .from("bookings")
      .select(`
        id,
        booking_date,
        start_time,
        total_price,
        buddy_id,
        tourist_id,
        created_at,
        experience:experiences (name),
        buddy_profile:buddy_profiles!inner (user_id)
      `)
      .eq("status", "pending");

    if (fetchError) {
      console.error("Error fetching pending bookings:", fetchError);
      throw fetchError;
    }

    console.log(`Found ${pendingBookings?.length || 0} pending bookings to check`);

    const cancelledBookings: string[] = [];

    for (const booking of pendingBookings || []) {
      // Parse the start datetime in Sabah timezone
      const startDateTimeStr = `${booking.booking_date}T${booking.start_time}`;
      const startDateTime = new Date(startDateTimeStr);
      
      // Parse the created_at timestamp (already in UTC)
      const createdAt = new Date(booking.created_at);
      
      // Calculate hours until trip starts (in Sabah timezone)
      const hoursUntilStart = (startDateTime.getTime() - (now.getTime() + sabahOffset)) / (1000 * 60 * 60);
      
      // Calculate hours since booking was created
      const hoursSinceCreated = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
      
      // Calculate days since booking was created
      const daysSinceCreated = hoursSinceCreated / 24;

      console.log(`Booking ${booking.id}: Start (Sabah): ${startDateTimeStr}, Hours until start: ${hoursUntilStart.toFixed(2)}, Days since created: ${daysSinceCreated.toFixed(2)}`);

      // Auto-cancel if:
      // 1. Less than 24 hours before trip starts, OR
      // 2. More than 3 days since booking was requested
      const shouldCancel = hoursUntilStart <= 24 || daysSinceCreated >= 3;

      if (shouldCancel) {
        const cancelReason = hoursUntilStart <= 24 
          ? "Less than 24 hours before trip start" 
          : "Booking not accepted within 3 days";
        
        console.log(`Auto-cancelling booking ${booking.id}: ${cancelReason}`);

        // Handle the joined data
        const buddyProfileData = Array.isArray(booking.buddy_profile) 
          ? booking.buddy_profile[0] 
          : booking.buddy_profile;
        const experienceData = Array.isArray(booking.experience) 
          ? booking.experience[0] 
          : booking.experience;
        
        const buddyUserId = buddyProfileData?.user_id;
        const experienceName = experienceData?.name || "booking";
        const totalPrice = Number(booking.total_price);

        // Update booking status to cancelled
        const { error: updateError } = await supabase
          .from("bookings")
          .update({ 
            status: "cancelled",
          })
          .eq("id", booking.id);

        if (updateError) {
          console.error(`Error cancelling booking ${booking.id}:`, updateError);
          continue;
        }

        // Refund escrow to tourist (full refund, no cancellation fee)
        const { error: escrowError } = await supabase
          .from("escrow_transactions")
          .update({ 
            status: "refunded",
            released_at: now.toISOString()
          })
          .eq("booking_id", booking.id);

        if (escrowError) {
          console.error(`Error updating escrow for booking ${booking.id}:`, escrowError);
        }

        // Update payment intent to refunded
        const { error: paymentError } = await supabase
          .from("payment_intents")
          .update({ status: "refunded" })
          .eq("booking_id", booking.id);

        if (paymentError) {
          console.error(`Error updating payment intent for booking ${booking.id}:`, paymentError);
        }

        // Record refund transaction for tourist
        const { error: refundError } = await supabase
          .from("transaction_history")
          .insert({
            user_id: booking.tourist_id,
            booking_id: booking.id,
            transaction_type: "refund",
            amount: totalPrice,
            description: `Full refund for auto-cancelled ${experienceName} - ${cancelReason}`
          });

        if (refundError) {
          console.error(`Error recording refund for booking ${booking.id}:`, refundError);
        }

        // Send notification message to tourist
        if (buddyUserId) {
          await supabase.from("messages").insert({
            sender_id: buddyUserId,
            receiver_id: booking.tourist_id,
            content: `Your booking for "${experienceName}" has been automatically cancelled because the buddy did not accept it in time. A full refund of RM ${totalPrice.toLocaleString()} has been processed. We apologize for the inconvenience.`,
            booking_id: booking.id,
          });
        }

        cancelledBookings.push(booking.id);
        console.log(`Successfully auto-cancelled booking ${booking.id} with full refund`);
      }
    }

    console.log(`Auto-cancel job finished. Cancelled ${cancelledBookings.length} bookings.`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        cancelledCount: cancelledBookings.length,
        cancelledBookings 
      }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in auto-cancel-pending function:", error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500 
      }
    );
  }
});
