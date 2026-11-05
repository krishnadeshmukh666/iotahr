ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS photo_data text;
ALTER TABLE public.employees ADD CONSTRAINT employee_photo_size CHECK (photo_data IS NULL OR (length(photo_data) <= 400000 AND photo_data LIKE 'data:image/%'));
CREATE OR REPLACE FUNCTION public.get_employee_photos() RETURNS TABLE(email text, photo_data text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT lower(e.email), e.photo_data FROM public.employees e WHERE e.photo_data IS NOT NULL AND public.is_org_member(auth.uid()) $$;
CREATE OR REPLACE FUNCTION public.set_my_photo(_photo text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  UPDATE public.employees SET photo_data = _photo WHERE user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'no employee profile linked to this account'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.get_employee_photos() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.set_my_photo(text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.get_employee_photos() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_my_photo(text) TO authenticated;