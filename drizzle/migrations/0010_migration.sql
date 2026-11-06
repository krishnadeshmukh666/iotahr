DROP POLICY IF EXISTS "Staff read employees" ON public.employees;
CREATE POLICY "Staff read employees" ON public.employees FOR SELECT TO authenticated
USING (is_admin_staff(auth.uid()) OR (user_id = auth.uid() AND status = 'active'));