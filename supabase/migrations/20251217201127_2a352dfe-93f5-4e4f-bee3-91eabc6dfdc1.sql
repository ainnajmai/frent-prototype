-- Allow buddies to delete their own experiences
CREATE POLICY "Buddies can delete own experiences" 
ON public.experiences 
FOR DELETE 
USING (id IN (
  SELECT buddy_services.experience_id
  FROM buddy_services
  WHERE buddy_services.buddy_id = get_buddy_profile_id(auth.uid())
));

-- Allow buddies to delete their own services
CREATE POLICY "Buddies can delete own services" 
ON public.buddy_services 
FOR DELETE 
USING (buddy_id = get_buddy_profile_id(auth.uid()));