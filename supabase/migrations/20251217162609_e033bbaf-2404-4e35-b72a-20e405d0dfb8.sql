-- Fix search_path for update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Seed initial experiences data
INSERT INTO public.experiences (name, description, duration, image_url, base_price, tags) VALUES
('Photography Spots Tour', 'Discover the most Instagram-worthy locations in Sabah with a local photographer guide', '4 hours', '/placeholder.svg', 150.00, ARRAY['photography', 'scenic', 'nature']),
('Local Food Adventure', 'Taste authentic Sabahan cuisine at hidden local gems', '3 hours', '/placeholder.svg', 80.00, ARRAY['food', 'culture', 'local']),
('Island Hopping Experience', 'Explore pristine islands and snorkel in crystal-clear waters', '6 hours', '/placeholder.svg', 250.00, ARRAY['island', 'snorkeling', 'beach']),
('Mount Kinabalu Sunrise', 'Watch the breathtaking sunrise from Southeast Asias highest peak', '2 days', '/placeholder.svg', 500.00, ARRAY['hiking', 'adventure', 'nature']),
('Firefly River Cruise', 'Magical evening cruise to witness thousands of fireflies', '3 hours', '/placeholder.svg', 120.00, ARRAY['nature', 'evening', 'wildlife']);