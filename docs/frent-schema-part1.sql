-- PART 1 of 2. Run this first in the Supabase SQL Editor, then run part 2 as a separate query.

-- ===== supabase/migrations/20251217162542_38e514af-e3e5-4e3c-ada3-7f8c152bb886.sql =====
-- Create app_role enum for user roles
CREATE TYPE public.app_role AS ENUM ('tourist', 'buddy');

-- Create booking_status enum
CREATE TYPE public.booking_status AS ENUM ('pending', 'ongoing', 'completed', 'cancelled');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  phone TEXT,
  bio TEXT,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Create experiences/tours table
CREATE TABLE public.experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  duration TEXT,
  image_url TEXT,
  base_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create buddy_profiles table (additional buddy-specific info)
CREATE TABLE public.buddy_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  specialties TEXT[] DEFAULT '{}',
  rating DECIMAL(2,1) DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  total_sessions INTEGER DEFAULT 0,
  is_verified BOOLEAN DEFAULT false,
  verification_status TEXT DEFAULT 'not_applied',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create buddy_services table (services offered by each buddy)
CREATE TABLE public.buddy_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buddy_id UUID NOT NULL REFERENCES public.buddy_profiles(id) ON DELETE CASCADE,
  experience_id UUID NOT NULL REFERENCES public.experiences(id) ON DELETE CASCADE,
  price_modifier DECIMAL(10,2) DEFAULT 0,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(buddy_id, experience_id)
);

-- Create buddy_addons table (custom add-ons per buddy per service)
CREATE TABLE public.buddy_addons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buddy_service_id UUID NOT NULL REFERENCES public.buddy_services(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create bookings table
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tourist_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buddy_id UUID NOT NULL REFERENCES public.buddy_profiles(id) ON DELETE CASCADE,
  experience_id UUID NOT NULL REFERENCES public.experiences(id) ON DELETE CASCADE,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  status booking_status NOT NULL DEFAULT 'pending',
  total_price DECIMAL(10,2) NOT NULL,
  selected_addons UUID[] DEFAULT '{}',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create reviews table
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE UNIQUE,
  tourist_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buddy_id UUID NOT NULL REFERENCES public.buddy_profiles(id) ON DELETE CASCADE,
  trip_rating INTEGER NOT NULL CHECK (trip_rating >= 1 AND trip_rating <= 5),
  buddy_rating INTEGER NOT NULL CHECK (buddy_rating >= 1 AND buddy_rating <= 5),
  comment TEXT,
  buddy_reply TEXT,
  buddy_replied_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create messages table
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create buddy_schedule table (availability slots)
CREATE TABLE public.buddy_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buddy_id UUID NOT NULL REFERENCES public.buddy_profiles(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buddy_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buddy_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buddy_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buddy_schedule ENABLE ROW LEVEL SECURITY;

-- Security definer function to check user role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to get buddy_profile_id for a user
CREATE OR REPLACE FUNCTION public.get_buddy_profile_id(_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.buddy_profiles WHERE user_id = _user_id LIMIT 1
$$;

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- User roles policies
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own roles" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Experiences policies (public read)
CREATE POLICY "Anyone can view experiences" ON public.experiences FOR SELECT USING (true);

-- Buddy profiles policies
CREATE POLICY "Anyone can view buddy profiles" ON public.buddy_profiles FOR SELECT USING (true);
CREATE POLICY "Buddies can update own profile" ON public.buddy_profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Buddies can insert own profile" ON public.buddy_profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Buddy services policies
CREATE POLICY "Anyone can view buddy services" ON public.buddy_services FOR SELECT USING (true);
CREATE POLICY "Buddies can manage own services" ON public.buddy_services FOR ALL TO authenticated 
  USING (buddy_id = public.get_buddy_profile_id(auth.uid()));

-- Buddy addons policies
CREATE POLICY "Anyone can view buddy addons" ON public.buddy_addons FOR SELECT USING (true);
CREATE POLICY "Buddies can manage own addons" ON public.buddy_addons FOR ALL TO authenticated 
  USING (buddy_service_id IN (SELECT id FROM public.buddy_services WHERE buddy_id = public.get_buddy_profile_id(auth.uid())));

-- Bookings policies
CREATE POLICY "Tourists can view own bookings" ON public.bookings FOR SELECT TO authenticated 
  USING (auth.uid() = tourist_id OR buddy_id = public.get_buddy_profile_id(auth.uid()));
CREATE POLICY "Tourists can create bookings" ON public.bookings FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = tourist_id);
CREATE POLICY "Booking participants can update" ON public.bookings FOR UPDATE TO authenticated 
  USING (auth.uid() = tourist_id OR buddy_id = public.get_buddy_profile_id(auth.uid()));

-- Reviews policies
CREATE POLICY "Anyone can view reviews" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Tourists can create reviews" ON public.reviews FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = tourist_id);
CREATE POLICY "Buddies can reply to reviews" ON public.reviews FOR UPDATE TO authenticated 
  USING (buddy_id = public.get_buddy_profile_id(auth.uid()));

-- Messages policies
CREATE POLICY "Users can view own messages" ON public.messages FOR SELECT TO authenticated 
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can send messages" ON public.messages FOR INSERT TO authenticated 
  WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Users can update own received messages" ON public.messages FOR UPDATE TO authenticated 
  USING (auth.uid() = receiver_id);

-- Buddy schedule policies
CREATE POLICY "Anyone can view buddy schedules" ON public.buddy_schedule FOR SELECT USING (true);
CREATE POLICY "Buddies can manage own schedule" ON public.buddy_schedule FOR ALL TO authenticated 
  USING (buddy_id = public.get_buddy_profile_id(auth.uid()));

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data ->> 'full_name');
  RETURN NEW;
END;
$$;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Function to update buddy rating when review is added
CREATE OR REPLACE FUNCTION public.update_buddy_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.buddy_profiles
  SET 
    rating = (SELECT AVG(buddy_rating) FROM public.reviews WHERE buddy_id = NEW.buddy_id),
    total_reviews = (SELECT COUNT(*) FROM public.reviews WHERE buddy_id = NEW.buddy_id),
    updated_at = now()
  WHERE id = NEW.buddy_id;
  RETURN NEW;
END;
$$;

-- Trigger to update buddy rating on new review
CREATE TRIGGER on_review_created
  AFTER INSERT ON public.reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.update_buddy_rating();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_experiences_updated_at BEFORE UPDATE ON public.experiences FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_buddy_profiles_updated_at BEFORE UPDATE ON public.buddy_profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_buddy_addons_updated_at BEFORE UPDATE ON public.buddy_addons FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- ===== supabase/migrations/20251217162609_e033bbaf-2404-4e35-b72a-20e405d0dfb8.sql =====
-- Fix search_path for update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Seed initial experiences data
INSERT INTO public.experiences (name, description, duration, image_url, base_price, tags) VALUES
('Photography Spots Tour', 'Discover the most Instagram-worthy locations in Sabah with a local photographer guide', '4 hours', '/placeholder.svg', 150.00, ARRAY['photography', 'scenic', 'nature']),
('Local Food Adventure', 'Taste authentic Sabahan cuisine at hidden local gems', '3 hours', '/placeholder.svg', 80.00, ARRAY['food', 'culture', 'local']),
('Island Hopping Experience', 'Explore pristine islands and snorkel in crystal-clear waters', '6 hours', '/placeholder.svg', 250.00, ARRAY['island', 'snorkeling', 'beach']),
('Mount Kinabalu Sunrise', 'Watch the breathtaking sunrise from Southeast Asias highest peak', '2 days', '/placeholder.svg', 500.00, ARRAY['hiking', 'adventure', 'nature']),
('Firefly River Cruise', 'Magical evening cruise to witness thousands of fireflies', '3 hours', '/placeholder.svg', 120.00, ARRAY['nature', 'evening', 'wildlife']);

-- ===== supabase/migrations/20251217193626_9af81fca-26fc-403a-b6fa-fc2d1a34ce3b.sql =====
-- Allow buddies to insert experiences (needed when creating services)
CREATE POLICY "Buddies can create experiences" 
ON public.experiences 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.buddy_profiles 
    WHERE user_id = auth.uid()
  )
);

-- Allow buddies to update their own experiences (via buddy_services link)
CREATE POLICY "Buddies can update own experiences" 
ON public.experiences 
FOR UPDATE 
USING (
  id IN (
    SELECT experience_id FROM public.buddy_services 
    WHERE buddy_id = get_buddy_profile_id(auth.uid())
  )
);

-- Create storage bucket for avatars
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true);

-- Allow anyone to view avatars
CREATE POLICY "Avatar images are publicly accessible" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'avatars');

-- Allow authenticated users to upload their own avatar
CREATE POLICY "Users can upload their own avatar" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to update their own avatar
CREATE POLICY "Users can update their own avatar" 
ON storage.objects 
FOR UPDATE 
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own avatar
CREATE POLICY "Users can delete their own avatar" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- ===== supabase/migrations/20251217195421_872b975b-5cb3-407d-b4ce-b317358ea408.sql =====
-- Add time_slots column to buddy_services for per-service custom time slots
ALTER TABLE public.buddy_services 
ADD COLUMN IF NOT EXISTS time_slots jsonb DEFAULT '[]'::jsonb;

-- Add image_url to experiences if not exists (for service photos)
-- experiences table already has image_url column based on types

-- Create storage bucket for service images
INSERT INTO storage.buckets (id, name, public) 
VALUES ('service-images', 'service-images', true)
ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for service images bucket
CREATE POLICY "Service images are publicly accessible" 
ON storage.objects FOR SELECT 
USING (bucket_id = 'service-images');

CREATE POLICY "Authenticated users can upload service images" 
ON storage.objects FOR INSERT 
WITH CHECK (bucket_id = 'service-images' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update their own service images" 
ON storage.objects FOR UPDATE 
USING (bucket_id = 'service-images' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own service images" 
ON storage.objects FOR DELETE 
USING (bucket_id = 'service-images' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ===== supabase/migrations/20251217201127_2a352dfe-93f5-4e4f-bee3-91eabc6dfdc1.sql =====
-- Allow buddies to delete their own experiences
CREATE POLICY "Buddies can delete own experiences" 
ON public.experiences 
FOR DELETE 
USING (id IN (
  SELECT buddy_services.experience_id
  FROM buddy_services
  WHERE buddy_services.buddy_id = get_buddy_profile_id(auth.uid())
));

-- Allow buddies to delete their own services
CREATE POLICY "Buddies can delete own services" 
ON public.buddy_services 
FOR DELETE 
USING (buddy_id = get_buddy_profile_id(auth.uid()));

-- ===== supabase/migrations/20251217223645_762c4129-f889-451a-a55d-eb6b3e29cdbd.sql =====
-- Create table for buddy blocked dates
CREATE TABLE public.buddy_blocked_dates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  buddy_id UUID NOT NULL REFERENCES public.buddy_profiles(id) ON DELETE CASCADE,
  blocked_date DATE NOT NULL,
  reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(buddy_id, blocked_date)
);

-- Enable RLS
ALTER TABLE public.buddy_blocked_dates ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view blocked dates"
ON public.buddy_blocked_dates
FOR SELECT
USING (true);

CREATE POLICY "Buddies can manage own blocked dates"
ON public.buddy_blocked_dates
FOR ALL
USING (buddy_id = get_buddy_profile_id(auth.uid()));

-- Add index for faster lookups
CREATE INDEX idx_buddy_blocked_dates_buddy_date ON public.buddy_blocked_dates(buddy_id, blocked_date);

-- ===== supabase/migrations/20251217225600_2cb7f62c-36ac-4d95-a730-1cd59902b40b.sql =====
-- Add location column to experiences table
ALTER TABLE public.experiences ADD COLUMN IF NOT EXISTS location text;

-- ===== supabase/migrations/20251218122521_ebb8e103-60c3-4e16-a11a-3dd67ba9b88b.sql =====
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

-- ===== supabase/migrations/20251219194114_17288bc0-4e48-4dfa-b058-7df543d8a604.sql =====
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

-- ===== supabase/migrations/20251219195413_6104f91b-1c1d-4a94-a271-0c0cd9f13a25.sql =====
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

-- ===== supabase/migrations/20251220172907_e4f8e2f9-c802-4d75-8f74-7eb588ed33ef.sql =====
-- Add onboarding_completed column to buddy_profiles if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'buddy_profiles' 
    AND column_name = 'onboarding_completed'
  ) THEN
    ALTER TABLE public.buddy_profiles ADD COLUMN onboarding_completed boolean DEFAULT false;
    UPDATE public.buddy_profiles SET onboarding_completed = true;
  END IF;
END $$;

-- Create policy for users to add buddy role (drop first if exists)
DROP POLICY IF EXISTS "Users can add buddy role to themselves" ON public.user_roles;

CREATE POLICY "Users can add buddy role to themselves"
ON public.user_roles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- ===== supabase/migrations/20251220175332_5ed7bc19-6418-4a71-b49f-e31024d4c1a5.sql =====
-- Add 'admin' to the app_role enum (must be committed separately)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'admin';
