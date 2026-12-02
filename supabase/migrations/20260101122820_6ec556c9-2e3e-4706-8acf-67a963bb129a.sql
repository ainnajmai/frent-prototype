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