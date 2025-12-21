-- Add pax_count (number of people) and addon_quantities (quantity per addon) to bookings
ALTER TABLE public.bookings 
ADD COLUMN pax_count integer NOT NULL DEFAULT 1,
ADD COLUMN addon_quantities jsonb DEFAULT '{}'::jsonb;

-- Add comment explaining the columns
COMMENT ON COLUMN public.bookings.pax_count IS 'Number of people for the booking';
COMMENT ON COLUMN public.bookings.addon_quantities IS 'JSON object mapping addon ID to quantity, e.g., {"addon-id-1": 2, "addon-id-2": 1}';