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