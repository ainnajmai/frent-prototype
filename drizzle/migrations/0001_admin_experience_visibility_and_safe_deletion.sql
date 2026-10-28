ALTER TABLE public.experiences ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.experiences.is_hidden IS 'Admin-controlled listing visibility; hidden experiences remain readable for booking history.';

CREATE OR REPLACE FUNCTION public.guard_experience_visibility()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF ((TG_OP = 'INSERT' AND NEW.is_hidden) OR (TG_OP = 'UPDATE' AND NEW.is_hidden IS DISTINCT FROM OLD.is_hidden))
    AND auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Only admins can change experience visibility.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_experience_visibility BEFORE INSERT OR UPDATE ON public.experiences
FOR EACH ROW EXECUTE FUNCTION public.guard_experience_visibility();

CREATE OR REPLACE FUNCTION public.guard_experience_deletion()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.bookings WHERE experience_id = OLD.id) THEN
    RAISE EXCEPTION 'This experience has bookings and cannot be deleted. Hide it instead to keep booking and payment records.' USING ERRCODE = '23503';
  END IF;
  RETURN OLD;
END;
$$;
CREATE TRIGGER protect_booked_experiences BEFORE DELETE ON public.experiences
FOR EACH ROW EXECUTE FUNCTION public.guard_experience_deletion();

CREATE OR REPLACE FUNCTION public.guard_booking_experience_visibility()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE hidden boolean;
BEGIN
  SELECT is_hidden INTO hidden FROM public.experiences WHERE id = NEW.experience_id FOR SHARE;
  IF hidden THEN
    RAISE EXCEPTION 'This experience is no longer available for new bookings.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER prevent_hidden_experience_booking BEFORE INSERT OR UPDATE OF experience_id ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.guard_booking_experience_visibility();

CREATE OR REPLACE FUNCTION public.admin_experience_list()
RETURNS TABLE(id uuid, name text, description text, base_price numeric, duration text, location text, image_url text, approval_status text, created_at timestamptz, is_hidden boolean, booking_count bigint)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin privileges required.' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY SELECT e.id, e.name, e.description, e.base_price, e.duration, e.location, e.image_url, e.approval_status, e.created_at, e.is_hidden, (SELECT count(*) FROM public.bookings b WHERE b.experience_id=e.id)
  FROM public.experiences e ORDER BY e.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_manage_experience(_experience_id uuid, _action text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE experience_name text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Admin privileges required.' USING ERRCODE = '42501';
  END IF;
  IF _action NOT IN ('hide', 'show', 'delete') OR _action IS NULL THEN
    RAISE EXCEPTION 'Invalid experience action.' USING ERRCODE = '22023';
  END IF;
  SELECT name INTO experience_name FROM public.experiences WHERE id = _experience_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Experience not found.' USING ERRCODE = 'P0002'; END IF;
  IF _action = 'delete' THEN
    DELETE FROM public.experiences WHERE id = _experience_id;
  ELSE
    UPDATE public.experiences SET is_hidden = (_action = 'hide') WHERE id = _experience_id;
  END IF;
  INSERT INTO public.admin_activity_logs(admin_id, action_type, target_type, target_id, details)
  VALUES(auth.uid(), CASE _action WHEN 'hide' THEN 'Hide Experience' WHEN 'show' THEN 'Show Experience' ELSE 'Delete Experience' END,
    'content', _experience_id, jsonb_build_object('name', experience_name));
END;
$$;
REVOKE ALL ON FUNCTION public.admin_experience_list() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_manage_experience(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_experience_list() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_manage_experience(uuid,text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.guard_experience_visibility() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_experience_deletion() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_booking_experience_visibility() FROM PUBLIC, anon, authenticated;