-- Add location column to experiences table
ALTER TABLE public.experiences ADD COLUMN IF NOT EXISTS location text;