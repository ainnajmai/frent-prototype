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