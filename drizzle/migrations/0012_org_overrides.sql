ALTER TABLE public.hr_items DROP CONSTRAINT IF EXISTS hr_items_kind_check;
ALTER TABLE public.hr_items ADD CONSTRAINT hr_items_kind_check CHECK (kind IN ('regs','tickets','reimb','assets','separations','applications','jobs','holidays','org'));
DROP POLICY IF EXISTS "Read hr items" ON public.hr_items;
CREATE POLICY "Read hr items" ON public.hr_items FOR SELECT TO authenticated USING (
  public.is_hr_or_super(auth.uid())
  OR (kind IN ('jobs','holidays','org') AND public.is_org_member(auth.uid()))
  OR user_id = auth.uid()
);