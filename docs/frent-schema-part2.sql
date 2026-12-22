-- PART 2 of 2. Run only after part 1 has finished successfully.

-- ===== supabase/migrations/20251220175420_59cf3c92-78e0-4e47-b710-12108b4d8b1c.sql =====
-- Create reports table for user/chat/booking reports
CREATE TABLE public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL,
  reported_user_id uuid,
  reported_booking_id uuid REFERENCES public.bookings(id),
  report_type text NOT NULL CHECK (report_type IN ('user', 'chat', 'booking', 'content')),
  reason text NOT NULL,
  evidence text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'resolved', 'dismissed')),
  resolution_notes text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create user_warnings table
CREATE TABLE public.user_warnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  issued_by uuid NOT NULL,
  reason text NOT NULL,
  severity text NOT NULL DEFAULT 'warning' CHECK (severity IN ('warning', 'temporary_suspension', 'permanent_ban')),
  suspension_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create admin_activity_logs table
CREATE TABLE public.admin_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL,
  action_type text NOT NULL,
  target_type text NOT NULL CHECK (target_type IN ('user', 'booking', 'report', 'chat', 'content', 'buddy_verification')),
  target_id uuid,
  details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create content_moderation table for tracking package/activity approvals
CREATE TABLE public.content_moderation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_type text NOT NULL CHECK (content_type IN ('experience', 'buddy_profile', 'image')),
  content_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid,
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create chat_flags table for flagged messages
CREATE TABLE public.chat_flags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.messages(id),
  flagged_by uuid NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'actioned', 'dismissed')),
  reviewed_by uuid,
  action_taken text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Add is_suspended and chat_disabled columns to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS is_suspended boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS suspension_reason text,
ADD COLUMN IF NOT EXISTS suspension_until timestamptz,
ADD COLUMN IF NOT EXISTS chat_disabled boolean DEFAULT false;

-- Add is_approved column to experiences for content moderation
ALTER TABLE public.experiences
ADD COLUMN IF NOT EXISTS is_approved boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS approval_status text DEFAULT 'approved';

-- Enable RLS on new tables
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_warnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_moderation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_flags ENABLE ROW LEVEL SECURITY;

-- RLS Policies for reports
CREATE POLICY "Users can create reports" ON public.reports
FOR INSERT WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Users can view own reports" ON public.reports
FOR SELECT USING (auth.uid() = reporter_id OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update reports" ON public.reports
FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for user_warnings (admin only)
CREATE POLICY "Admins can manage warnings" ON public.user_warnings
FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own warnings" ON public.user_warnings
FOR SELECT USING (auth.uid() = user_id);

-- RLS Policies for admin_activity_logs (admin only)
CREATE POLICY "Admins can view activity logs" ON public.admin_activity_logs
FOR SELECT USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert activity logs" ON public.admin_activity_logs
FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'));

-- RLS Policies for content_moderation (admin only)
CREATE POLICY "Admins can manage content moderation" ON public.content_moderation
FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS Policies for chat_flags
CREATE POLICY "Users can flag messages" ON public.chat_flags
FOR INSERT WITH CHECK (auth.uid() = flagged_by);

CREATE POLICY "Admins can manage chat flags" ON public.chat_flags
FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Create function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'admin'
  )
$$;

-- Create trigger for updated_at on reports
CREATE TRIGGER update_reports_updated_at
BEFORE UPDATE ON public.reports
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add policy for admins to view all profiles data
CREATE POLICY "Admins can view all user data" ON public.profiles
FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- Add policy for admins to update any profile (for suspensions)
CREATE POLICY "Admins can update any profile" ON public.profiles
FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- Add policy for admins to view all bookings
CREATE POLICY "Admins can view all bookings" ON public.bookings
FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- Add policy for admins to update any booking
CREATE POLICY "Admins can update any booking" ON public.bookings
FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- Add policy for admins to view all messages (for moderation)
CREATE POLICY "Admins can view all messages" ON public.messages
FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- Add policy for admins to view all buddy profiles
CREATE POLICY "Admins can update buddy profiles" ON public.buddy_profiles
FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- Add policy for admins to view/update experiences
CREATE POLICY "Admins can update any experience" ON public.experiences
FOR UPDATE USING (has_role(auth.uid(), 'admin'));

-- ===== supabase/migrations/20251220192427_34b55c25-35ea-490f-abef-269ed80e16e1.sql =====
-- Create storage bucket for report evidence (screenshots)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('report-evidence', 'report-evidence', false)
ON CONFLICT (id) DO NOTHING;

-- Create policy for authenticated users to upload their own evidence
CREATE POLICY "Users can upload their own report evidence"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'report-evidence' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Create policy for users to view their own uploaded evidence
CREATE POLICY "Users can view their own report evidence"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'report-evidence' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Create policy for admins to view all report evidence
CREATE POLICY "Admins can view all report evidence"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'report-evidence' 
  AND has_role(auth.uid(), 'admin'::app_role)
);

-- Create policy for users to delete their own evidence
CREATE POLICY "Users can delete their own report evidence"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'report-evidence' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- ===== supabase/migrations/20251221034455_b790724d-123a-4d02-88dc-87cbeb10ace2.sql =====
-- Make report-evidence bucket public so URLs can be accessed
UPDATE storage.buckets SET public = true WHERE id = 'report-evidence';

-- ===== supabase/migrations/20251221034628_46659678-eb92-422e-a3b8-b1f8ada57030.sql =====
-- Drop the old constraint and add new one with correct values
ALTER TABLE public.reports DROP CONSTRAINT reports_report_type_check;

ALTER TABLE public.reports ADD CONSTRAINT reports_report_type_check 
  CHECK (report_type = ANY (ARRAY['inappropriate_behavior', 'scam', 'harassment', 'spam', 'other']));

-- ===== supabase/migrations/20251221060806_686fddd1-d276-49a9-8735-8cc25e1762a5.sql =====
-- Add cancellation_fee to transaction_type enum
ALTER TYPE public.transaction_type ADD VALUE IF NOT EXISTS 'cancellation_fee';

-- ===== supabase/migrations/20251221190318_df523300-0f65-4b1c-ba59-cbbe6955d046.sql =====
-- Add pax_count (number of people) and addon_quantities (quantity per addon) to bookings
ALTER TABLE public.bookings 
ADD COLUMN pax_count integer NOT NULL DEFAULT 1,
ADD COLUMN addon_quantities jsonb DEFAULT '{}'::jsonb;

-- Add comment explaining the columns
COMMENT ON COLUMN public.bookings.pax_count IS 'Number of people for the booking';
COMMENT ON COLUMN public.bookings.addon_quantities IS 'JSON object mapping addon ID to quantity, e.g., {"addon-id-1": 2, "addon-id-2": 1}';

-- ===== supabase/migrations/20251221191550_64ec6ec8-0526-4ba3-b144-153f4e46b311.sql =====
-- Enable pg_cron and pg_net extensions for scheduled tasks
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Grant usage to postgres user
GRANT USAGE ON SCHEMA cron TO postgres;

-- ===== supabase/migrations/20260101122820_6ec556c9-2e3e-4706-8acf-67a963bb129a.sql =====
-- ==========================================
-- FIX 1: Admin Role Self-Assignment Vulnerability
-- ==========================================

-- Drop the overly permissive policies that allow any role insertion
DROP POLICY IF EXISTS "Users can insert own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can add buddy role to themselves" ON public.user_roles;

-- Create restricted policy: Users can only add tourist or buddy roles to themselves
CREATE POLICY "Users can add tourist or buddy role only" 
ON public.user_roles FOR INSERT 
WITH CHECK (
  auth.uid() = user_id 
  AND role IN ('tourist'::app_role, 'buddy'::app_role)
);

-- Create policy for admins to assign any role (including admin)
CREATE POLICY "Admins can assign any role" 
ON public.user_roles FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role)
);

-- ==========================================
-- FIX 2: Profiles Public PII Exposure
-- ==========================================

-- Drop the overly permissive profile view policy
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

-- Users can always view their own full profile
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

-- Users can view profiles of verified buddies (for browsing)
CREATE POLICY "View verified buddy profiles"
ON public.profiles FOR SELECT
USING (
  id IN (
    SELECT bp.user_id 
    FROM buddy_profiles bp 
    WHERE bp.is_verified = true OR bp.onboarding_completed = true
  )
);

-- Users can view profiles of their booking partners (tourist sees buddy, buddy sees tourist)
CREATE POLICY "View booking partner profiles"
ON public.profiles FOR SELECT
USING (
  id IN (
    -- Buddies can see their tourists
    SELECT b.tourist_id FROM bookings b
    WHERE b.buddy_id IN (
      SELECT bp.id FROM buddy_profiles bp WHERE bp.user_id = auth.uid()
    )
    UNION
    -- Tourists can see their buddies' user profiles
    SELECT bp.user_id FROM buddy_profiles bp
    WHERE bp.id IN (
      SELECT b.buddy_id FROM bookings b WHERE b.tourist_id = auth.uid()
    )
  )
);

-- Users in conversations can see each other's profiles
CREATE POLICY "View message partner profiles"
ON public.profiles FOR SELECT
USING (
  id IN (
    SELECT sender_id FROM messages WHERE receiver_id = auth.uid()
    UNION
    SELECT receiver_id FROM messages WHERE sender_id = auth.uid()
  )
);

-- ===== supabase/migrations/20260101124008_0abe5e7e-f5d7-4b4f-ba07-6f46458d406e.sql =====
-- ==========================================
-- 1. Enable pg_cron and pg_net extensions for scheduled functions
-- ==========================================
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- ==========================================
-- 2. Create notifications table for in-app notifications
-- ==========================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type TEXT NOT NULL, -- 'message', 'booking', 'report_update', 'warning', 'review', 'system'
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}'::jsonb,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Policies for notifications
CREATE POLICY "Users can view own notifications"
ON public.notifications FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
ON public.notifications FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "System can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (true);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread 
ON public.notifications(user_id, is_read, created_at DESC);

-- ==========================================
-- 3. Create push_subscriptions table for browser push notifications
-- ==========================================
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  endpoint TEXT NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, endpoint)
);

-- Enable RLS
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Policies for push subscriptions
CREATE POLICY "Users can manage own push subscriptions"
ON public.push_subscriptions FOR ALL
USING (auth.uid() = user_id);

-- ==========================================
-- 4. Enable realtime for notifications table
-- ==========================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- ===== drizzle/migrations/0000_admins_view_all_roles.sql =====
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can remove roles" ON public.user_roles FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::app_role));

-- ===== drizzle/migrations/0001_admin_experience_visibility_and_safe_deletion.sql =====
ALTER TABLE public.experiences ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.experiences.is_hidden IS 'Admin-controlled listing visibility; hidden experiences remain readable for booking history.';

CREATE OR REPLACE FUNCTION public.guard_experience_visibility()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF ((TG_OP = 'INSERT' AND NEW.is_hidden) OR (TG_OP = 'UPDATE' AND NEW.is_hidden IS DISTINCT FROM OLD.is_hidden))
    AND auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can change experience visibility.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_experience_visibility BEFORE INSERT OR UPDATE ON public.experiences
FOR EACH ROW EXECUTE FUNCTION public.guard_experience_visibility();

CREATE OR REPLACE FUNCTION public.guard_experience_deletion()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.bookings WHERE experience_id = OLD.id) THEN
    RAISE EXCEPTION 'This experience has bookings and cannot be deleted. Hide it instead to keep booking and payment records.' USING ERRCODE = '23503';
  END IF;
  RETURN OLD;
END;
$$;
CREATE TRIGGER protect_booked_experiences BEFORE DELETE ON public.experiences
FOR EACH ROW EXECUTE FUNCTION public.guard_experience_deletion();

CREATE OR REPLACE FUNCTION public.guard_booking_experience_visibility()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE hidden boolean;
BEGIN
  SELECT is_hidden INTO hidden FROM public.experiences WHERE id = NEW.experience_id FOR SHARE;
  IF hidden THEN
    RAISE EXCEPTION 'This experience is no longer available for new bookings.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER prevent_hidden_experience_booking BEFORE INSERT OR UPDATE OF experience_id ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.guard_booking_experience_visibility();

CREATE OR REPLACE FUNCTION public.admin_experience_list()
RETURNS TABLE(id uuid, name text, description text, base_price numeric, duration text, location text, image_url text, approval_status text, created_at timestamptz, is_hidden boolean, booking_count bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin privileges required.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT e.id, e.name, e.description, e.base_price, e.duration, e.location, e.image_url, e.approval_status, e.created_at, e.is_hidden, (SELECT count(*) FROM public.bookings b WHERE b.experience_id=e.id)
  FROM public.experiences e ORDER BY e.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_manage_experience(_experience_id uuid, _action text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE experience_name text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin privileges required.' USING ERRCODE = '42501';
  END IF;
  IF _action NOT IN ('hide', 'show', 'delete') OR _action IS NULL THEN
    RAISE EXCEPTION 'Invalid experience action.' USING ERRCODE = '22023';
  END IF;
  SELECT name INTO experience_name FROM public.experiences WHERE id = _experience_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Experience not found.' USING ERRCODE = 'P0002'; END IF;
  IF _action = 'delete' THEN
    DELETE FROM public.experiences WHERE id = _experience_id;
  ELSE
    UPDATE public.experiences SET is_hidden = (_action = 'hide') WHERE id = _experience_id;
  END IF;
  INSERT INTO public.admin_activity_logs(admin_id, action_type, target_type, target_id, details)
  VALUES(auth.uid(), CASE _action WHEN 'hide' THEN 'Hide Experience' WHEN 'show' THEN 'Show Experience' ELSE 'Delete Experience' END,
    'content', _experience_id, jsonb_build_object('name', experience_name));
END;
$$;
REVOKE ALL ON FUNCTION public.admin_experience_list() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_manage_experience(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_experience_list() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_manage_experience(uuid,text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.guard_experience_visibility() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_experience_deletion() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_booking_experience_visibility() FROM PUBLIC, anon, authenticated;

-- ===== drizzle/migrations/0002_harden_notifications_and_service_images_rls.sql =====
-- 1. Remove overly permissive INSERT policy on public.notifications
-- Edge functions use service_role (which bypasses RLS) to insert notifications.
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;

-- 2. Bind service-images uploads to the caller's own user folder
DROP POLICY IF EXISTS "Authenticated users can upload service images" ON storage.objects;
CREATE POLICY "Authenticated users can upload service images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'service-images'
  AND (storage.foldername(name))[1] = (select auth.uid()::text)
);

CREATE TABLE public.favourite_buddies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tourist_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buddy_id uuid NOT NULL REFERENCES public.buddy_profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tourist_id, buddy_id)
);

ALTER TABLE public.favourite_buddies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tourists view own favourites" ON public.favourite_buddies
  FOR SELECT TO authenticated USING (auth.uid() = tourist_id);
CREATE POLICY "Tourists add own favourites" ON public.favourite_buddies
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = tourist_id);
CREATE POLICY "Tourists remove own favourites" ON public.favourite_buddies
  FOR DELETE TO authenticated USING (auth.uid() = tourist_id);