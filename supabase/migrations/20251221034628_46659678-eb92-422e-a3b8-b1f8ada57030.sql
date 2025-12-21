-- Drop the old constraint and add new one with correct values
ALTER TABLE public.reports DROP CONSTRAINT reports_report_type_check;

ALTER TABLE public.reports ADD CONSTRAINT reports_report_type_check 
  CHECK (report_type = ANY (ARRAY['inappropriate_behavior', 'scam', 'harassment', 'spam', 'other']));