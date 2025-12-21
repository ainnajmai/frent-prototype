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

    console.log("Starting auto-complete trips job...");

    // Get current timestamp in Sabah, Malaysia timezone (UTC+8)
    const now = new Date();
    const sabahOffset = 8 * 60 * 60 * 1000; // 8 hours in milliseconds
    const sabahNow = new Date(now.getTime() + sabahOffset);
    
    console.log(`Current UTC time: ${now.toISOString()}`);
    console.log(`Current Sabah time: ${sabahNow.toISOString()}`);

    // Find ongoing bookings where end time was more than 24 hours ago
    const { data: bookingsToComplete, error: fetchError } = await supabase
      .from("bookings")
      .select(`
        id,
        booking_date,
        end_time,
        total_price,
        buddy_id,
        tourist_id,
        experience:experiences (name),
        buddy_profile:buddy_profiles!inner (user_id)
      `)
      .eq("status", "ongoing");

    if (fetchError) {
      console.error("Error fetching bookings:", fetchError);
      throw fetchError;
    }

    console.log(`Found ${bookingsToComplete?.length || 0} ongoing bookings to check`);

    const completedBookings: string[] = [];

    for (const booking of bookingsToComplete || []) {
      // Parse the end datetime - booking dates and times are stored in Sabah timezone
      // So we need to compare with Sabah time
      const endDateTimeStr = `${booking.booking_date}T${booking.end_time}`;
      const endDateTime = new Date(endDateTimeStr);
      
      // Calculate hours since end in Sabah timezone
      // The booking time is already in Sabah local time, so we add UTC offset to current time
      const hoursSinceEnd = (now.getTime() + sabahOffset - endDateTime.getTime()) / (1000 * 60 * 60);

      console.log(`Booking ${booking.id}: End datetime (Sabah): ${endDateTimeStr}, Hours since end: ${hoursSinceEnd.toFixed(2)}`);

      // If more than 24 hours have passed since the trip ended
      if (hoursSinceEnd >= 24) {
        console.log(`Auto-completing booking ${booking.id}...`);

        // Handle the joined data - it comes as an array or object
        const buddyProfileData = Array.isArray(booking.buddy_profile) 
          ? booking.buddy_profile[0] 
          : booking.buddy_profile;
        const experienceData = Array.isArray(booking.experience) 
          ? booking.experience[0] 
          : booking.experience;
        
        const buddyUserId = buddyProfileData?.user_id;
        const experienceName = experienceData?.name || "booking";
        const totalPrice = Number(booking.total_price);
        const platformFee = Math.round(totalPrice * 0.1 * 100) / 100;
        const buddyPayout = Math.round((totalPrice - platformFee) * 100) / 100;

        // Update booking status to completed
        const { error: updateError } = await supabase
          .from("bookings")
          .update({ 
            status: "completed",
            completed_at: now.toISOString()
          })
          .eq("id", booking.id);

        if (updateError) {
          console.error(`Error updating booking ${booking.id}:`, updateError);
          continue;
        }

        // Update escrow to released
        const { error: escrowError } = await supabase
          .from("escrow_transactions")
          .update({ 
            status: "released",
            released_at: now.toISOString()
          })
          .eq("booking_id", booking.id);

        if (escrowError) {
          console.error(`Error updating escrow for booking ${booking.id}:`, escrowError);
        }

        // Update payment intent to released
        const { error: paymentError } = await supabase
          .from("payment_intents")
          .update({ status: "released" })
          .eq("booking_id", booking.id);

        if (paymentError) {
          console.error(`Error updating payment intent for booking ${booking.id}:`, paymentError);
        }

        // Record payout transaction for buddy
        if (buddyUserId) {
          const { error: payoutError } = await supabase
            .from("transaction_history")
            .insert({
              user_id: buddyUserId,
              booking_id: booking.id,
              transaction_type: "payout",
              amount: buddyPayout,
              description: `Auto-completed payout for ${experienceName}`
            });

          if (payoutError) {
            console.error(`Error recording payout for booking ${booking.id}:`, payoutError);
          }

          // Record platform fee
          const { error: feeError } = await supabase
            .from("transaction_history")
            .insert({
              user_id: buddyUserId,
              booking_id: booking.id,
              transaction_type: "platform_fee",
              amount: platformFee,
              description: "Platform fee (10%)"
            });

          if (feeError) {
            console.error(`Error recording platform fee for booking ${booking.id}:`, feeError);
          }

          // Send notification message to both parties
          await supabase.from("messages").insert({
            sender_id: buddyUserId,
            receiver_id: booking.tourist_id,
            content: `Your trip for "${experienceName}" has been automatically marked as completed. Payment has been released to your guide. We hope you had a great time! Feel free to leave a review.`,
            booking_id: booking.id,
          });
        }

        completedBookings.push(booking.id);
        console.log(`Successfully auto-completed booking ${booking.id}`);
      }
    }

    console.log(`Auto-complete job finished. Completed ${completedBookings.length} bookings.`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        completedCount: completedBookings.length,
        completedBookings 
      }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200 
      }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in auto-complete-trips function:", error);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500 
      }
    );
  }
});