CREATE OR REPLACE FUNCTION public.is_org_member(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;
REVOKE EXECUTE ON FUNCTION public.is_org_member(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.is_org_member(uuid) TO authenticated;

ALTER POLICY "Everyone reads announcements" ON public.announcements USING (public.is_org_member(auth.uid()));
ALTER POLICY "Everyone reads settings" ON public.company_settings USING (public.is_org_member(auth.uid()));
ALTER POLICY "Everyone reads leave types" ON public.leave_types USING (public.is_org_member(auth.uid()));
ALTER POLICY "Everyone reads policies" ON public.policy_documents USING (public.is_org_member(auth.uid()));
ALTER POLICY "Everyone reads holidays" ON public.holidays USING (public.is_org_member(auth.uid()));
ALTER POLICY "Authenticated read policies" ON storage.objects USING (bucket_id = 'policies' AND public.is_org_member(auth.uid()));