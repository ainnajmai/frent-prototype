-- Allow booking participants to insert escrow transactions
CREATE POLICY "Booking participants can insert escrow" 
ON public.escrow_transactions 
FOR INSERT 
WITH CHECK (
  booking_id IN (
    SELECT id FROM bookings 
    WHERE tourist_id = auth.uid() 
    OR buddy_id = get_buddy_profile_id(auth.uid())
  )
);

-- Allow booking participants to update escrow transactions
CREATE POLICY "Booking participants can update escrow" 
ON public.escrow_transactions 
FOR UPDATE 
USING (
  booking_id IN (
    SELECT id FROM bookings 
    WHERE tourist_id = auth.uid() 
    OR buddy_id = get_buddy_profile_id(auth.uid())
  )
);

-- Allow users to insert their own transactions
CREATE POLICY "Users can insert own transactions" 
ON public.transaction_history 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Also allow inserting transactions for bookings the user participates in
CREATE POLICY "Booking participants can insert transactions" 
ON public.transaction_history 
FOR INSERT 
WITH CHECK (
  booking_id IN (
    SELECT id FROM bookings 
    WHERE tourist_id = auth.uid() 
    OR buddy_id = get_buddy_profile_id(auth.uid())
  )
);