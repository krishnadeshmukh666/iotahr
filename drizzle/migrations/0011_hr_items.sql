CREATE TABLE public.hr_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('regs','tickets','reimb','assets','separations','applications','jobs','holidays')),
  user_id uuid DEFAULT auth.uid(),
  employee_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  status text,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX hr_items_kind_idx ON public.hr_items(kind, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.hr_items TO authenticated;
GRANT ALL ON public.hr_items TO service_role;
ALTER TABLE public.hr_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Read hr items" ON public.hr_items FOR SELECT TO authenticated USING (
  public.is_hr_or_super(auth.uid())
  OR (kind IN ('jobs','holidays') AND public.is_org_member(auth.uid()))
  OR user_id = auth.uid()
);
CREATE POLICY "Create hr items" ON public.hr_items FOR INSERT TO authenticated WITH CHECK (
  public.is_hr_or_super(auth.uid())
  OR (user_id = auth.uid() AND kind IN ('regs','tickets','reimb','separations','applications'))
);
CREATE POLICY "Update hr items" ON public.hr_items FOR UPDATE TO authenticated USING (
  public.is_hr_or_super(auth.uid()) OR (user_id = auth.uid() AND kind IN ('tickets','separations','assets'))
);
CREATE POLICY "HR deletes hr items" ON public.hr_items FOR DELETE TO authenticated USING (public.is_hr_or_super(auth.uid()));

CREATE OR REPLACE FUNCTION public.hr_items_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE hr boolean := public.is_hr_or_super(auth.uid());
BEGIN
  NEW.status := COALESCE(NEW.data->>'status', NEW.data->>'returnStatus');
  NEW.updated_at := now();
  IF NEW.employee_id IS NULL AND NEW.user_id IS NOT NULL THEN
    SELECT id INTO NEW.employee_id FROM public.employees WHERE user_id = NEW.user_id LIMIT 1;
  END IF;
  IF hr OR auth.uid() IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.kind <> 'applications' AND NEW.status NOT IN ('Pending','Open') THEN
      RAISE EXCEPTION 'New requests must start as pending';
    END IF;
    RETURN NEW;
  END IF;
  -- owner updates
  IF NEW.user_id <> OLD.user_id OR NEW.kind <> OLD.kind OR NEW.employee_id IS DISTINCT FROM OLD.employee_id THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF OLD.kind = 'tickets' THEN
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'Closed' THEN RAISE EXCEPTION 'Only staff can change ticket status'; END IF;
  ELSIF OLD.kind = 'separations' THEN
    IF (NEW.data - 'status') <> (OLD.data - 'status') OR NOT (OLD.status = 'Pending' AND NEW.status = 'Withdrawn') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  ELSIF OLD.kind = 'assets' THEN
    IF (NEW.data - 'returnStatus') <> (OLD.data - 'returnStatus') OR NOT (OLD.status = 'In Use' AND NEW.status = 'Return Requested') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  ELSE
    RAISE EXCEPTION 'Not allowed';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER hr_items_guard BEFORE INSERT OR UPDATE ON public.hr_items FOR EACH ROW EXECUTE FUNCTION public.hr_items_guard();