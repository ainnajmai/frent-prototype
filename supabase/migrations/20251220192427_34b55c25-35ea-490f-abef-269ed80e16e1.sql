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