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