-- Drop existing restrictive SELECT policy on payment_intents
DROP POLICY IF EXISTS "Tourists can view own payment intents" ON public.payment_intents;

-- Create new policy allowing booking participants to view payment intents
CREATE POLICY "Booking participants can view payment intents" 
ON public.payment_intents 
FOR SELECT 
USING (
  tourist_id = auth.uid() 
  OR booking_id IN (
    SELECT id FROM bookings 
    WHERE buddy_id = get_buddy_profile_id(auth.uid())
  )
);

-- Drop existing restrictive UPDATE policy on payment_intents  
DROP POLICY IF EXISTS "Tourists can update own payment intents" ON public.payment_intents;

-- Create new policy allowing booking participants to update payment intents
CREATE POLICY "Booking participants can update payment intents" 
ON public.payment_intents 
FOR UPDATE 
USING (
  tourist_id = auth.uid() 
  OR booking_id IN (
    SELECT id FROM bookings 
    WHERE buddy_id = get_buddy_profile_id(auth.uid())
  )
);