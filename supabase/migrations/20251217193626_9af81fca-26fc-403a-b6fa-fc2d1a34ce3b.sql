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