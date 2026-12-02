-- Make report-evidence bucket public so URLs can be accessed
UPDATE storage.buckets SET public = true WHERE id = 'report-evidence';