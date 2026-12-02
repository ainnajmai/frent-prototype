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