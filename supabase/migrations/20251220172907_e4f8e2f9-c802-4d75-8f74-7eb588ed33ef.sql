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