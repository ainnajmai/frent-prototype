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