-- Create enum for payment status
CREATE TYPE public.payment_status AS ENUM ('pending', 'authorized', 'charged', 'in_escrow', 'released', 'refunded', 'partially_refunded');

-- Create enum for transaction type
CREATE TYPE public.transaction_type AS ENUM ('charge', 'refund', 'partial_refund', 'payout', 'platform_fee', 'penalty');

-- Create payment_intents table (stores payment authorization before charge)
CREATE TABLE public.payment_intents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  tourist_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'card',
  payment_details JSONB DEFAULT '{}',
  status public.payment_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  charged_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(booking_id)
);

-- Create escrow_transactions table (tracks money held in escrow)
CREATE TABLE public.escrow_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  payment_intent_id UUID NOT NULL REFERENCES public.payment_intents(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  platform_fee NUMERIC NOT NULL DEFAULT 0,
  buddy_payout NUMERIC NOT NULL DEFAULT 0,
  status public.payment_status NOT NULL DEFAULT 'in_escrow',
  released_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create transaction_history table (audit trail)
CREATE TABLE public.transaction_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  transaction_type public.transaction_type NOT NULL,
  amount NUMERIC NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escrow_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_history ENABLE ROW LEVEL SECURITY;

-- Payment intents policies
CREATE POLICY "Tourists can view own payment intents"
ON public.payment_intents FOR SELECT
USING (auth.uid() = tourist_id);

CREATE POLICY "Tourists can create payment intents"
ON public.payment_intents FOR INSERT
WITH CHECK (auth.uid() = tourist_id);

CREATE POLICY "Tourists can update own payment intents"
ON public.payment_intents FOR UPDATE
USING (auth.uid() = tourist_id);

-- Escrow policies (view only for participants)
CREATE POLICY "Booking participants can view escrow"
ON public.escrow_transactions FOR SELECT
USING (
  booking_id IN (
    SELECT id FROM public.bookings 
    WHERE tourist_id = auth.uid() OR buddy_id = get_buddy_profile_id(auth.uid())
  )
);

-- Transaction history policies
CREATE POLICY "Users can view own transactions"
ON public.transaction_history FOR SELECT
USING (auth.uid() = user_id);

-- Add scheduled_end_time to bookings for auto-complete tracking
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS scheduled_end_at TIMESTAMP WITH TIME ZONE;

-- Add completed_at to bookings
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP WITH TIME ZONE;

-- Create trigger for updated_at on payment_intents
CREATE TRIGGER update_payment_intents_updated_at
BEFORE UPDATE ON public.payment_intents
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create trigger for updated_at on escrow_transactions
CREATE TRIGGER update_escrow_transactions_updated_at
BEFORE UPDATE ON public.escrow_transactions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();