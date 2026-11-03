ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS menstrual_leave_eligible boolean NOT NULL DEFAULT false;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS gap_override_reason text;
ALTER TABLE public.leave_requests ADD COLUMN IF NOT EXISTS overridden_by uuid;

CREATE OR REPLACE FUNCTION public.is_menstrual_type(_type_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.leave_types WHERE id = _type_id AND name ILIKE 'menstrual%')
$$;

CREATE OR REPLACE FUNCTION public.is_hr_or_super(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(_user_id,'super_admin') OR public.has_role(_user_id,'hr_admin')
$$;

CREATE OR REPLACE FUNCTION public.enforce_menstrual_leave()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _last date;
  _next date;
  _privileged boolean := public.is_hr_or_super(auth.uid());
BEGIN
  IF NOT public.is_menstrual_type(NEW.leave_type_id) OR NEW.status NOT IN ('pending','approved') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status IN ('pending','approved') AND NEW.from_date = OLD.from_date
     AND NEW.to_date = OLD.to_date AND NEW.leave_type_id = OLD.leave_type_id AND NEW.days = OLD.days THEN
    RETURN NEW; -- plain approval of an already-validated request
  END IF;
  IF NEW.from_date <> NEW.to_date OR NEW.days > 1 THEN
    RAISE EXCEPTION 'Menstrual leave is limited to 1 day per request.';
  END IF;
  IF NOT COALESCE((SELECT menstrual_leave_eligible FROM public.employees WHERE id = NEW.employee_id), false) THEN
    RAISE EXCEPTION 'This employee is not eligible for this leave type.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.leave_requests r
             WHERE r.employee_id = NEW.employee_id AND r.id <> NEW.id
               AND r.status IN ('pending','approved') AND public.is_menstrual_type(r.leave_type_id)
               AND date_trunc('month', r.from_date) = date_trunc('month', NEW.from_date)) THEN
    RAISE EXCEPTION 'Only 1 day of this leave is allowed per calendar month.';
  END IF;
  SELECT max(r.from_date) INTO _last FROM public.leave_requests r
   WHERE r.employee_id = NEW.employee_id AND r.id <> NEW.id
     AND r.status IN ('pending','approved') AND public.is_menstrual_type(r.leave_type_id)
     AND r.from_date <= NEW.from_date;
  IF _last IS NOT NULL AND NEW.from_date - _last < 21 THEN
    _next := _last + 21;
    IF _privileged AND length(trim(COALESCE(NEW.gap_override_reason,''))) >= 5 THEN
      NEW.overridden_by := auth.uid();
      PERFORM public.log_audit('menstrual_gap_override','leave_requests',NEW.id::text,
        jsonb_build_object('employee_id',NEW.employee_id,'date',NEW.from_date,'last',_last,'reason',NEW.gap_override_reason));
    ELSE
      RAISE EXCEPTION 'Last request was under 21 days ago. Next eligible date: %', to_char(_next,'DD Mon YYYY');
    END IF;
  ELSIF NOT _privileged THEN
    NEW.gap_override_reason := NULL;
    NEW.overridden_by := NULL;
  END IF;
  IF NOT _privileged THEN
    NEW.gap_override_reason := NULL; NEW.overridden_by := NULL;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_enforce_menstrual_leave ON public.leave_requests;
CREATE TRIGGER trg_enforce_menstrual_leave BEFORE INSERT OR UPDATE ON public.leave_requests
FOR EACH ROW EXECUTE FUNCTION public.enforce_menstrual_leave();

DROP POLICY IF EXISTS "Read leave requests" ON public.leave_requests;
CREATE POLICY "Read leave requests" ON public.leave_requests FOR SELECT TO authenticated USING (
  public.is_hr_or_super(auth.uid())
  OR EXISTS (SELECT 1 FROM public.employees e WHERE e.id = employee_id AND e.user_id = auth.uid())
  OR (public.has_role(auth.uid(),'manager') AND NOT public.is_menstrual_type(leave_type_id)
      AND EXISTS (SELECT 1 FROM public.employees e JOIN public.employees m ON e.manager_id = m.id WHERE e.id = employee_id AND m.user_id = auth.uid()))
);
DROP POLICY IF EXISTS "Approvers update leave" ON public.leave_requests;
CREATE POLICY "Approvers update leave" ON public.leave_requests FOR UPDATE TO authenticated USING (
  public.is_hr_or_super(auth.uid())
  OR (public.has_role(auth.uid(),'manager') AND NOT public.is_menstrual_type(leave_type_id)
      AND EXISTS (SELECT 1 FROM public.employees e JOIN public.employees m ON e.manager_id = m.id WHERE e.id = employee_id AND m.user_id = auth.uid()))
);

CREATE OR REPLACE FUNCTION public.menstrual_leave_usage(_year int)
RETURNS TABLE(employee_id uuid, full_name text, employee_code text, leave_date date, status text, overridden boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_hr_or_super(auth.uid()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  RETURN QUERY SELECT e.id, e.full_name, e.employee_code, r.from_date, r.status, r.overridden_by IS NOT NULL
    FROM public.leave_requests r JOIN public.employees e ON e.id = r.employee_id
   WHERE public.is_menstrual_type(r.leave_type_id) AND r.status IN ('pending','approved')
     AND extract(year FROM r.from_date) = _year
   ORDER BY e.full_name, r.from_date;
END $$;
REVOKE EXECUTE ON FUNCTION public.menstrual_leave_usage(int) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.menstrual_leave_usage(int) TO authenticated;