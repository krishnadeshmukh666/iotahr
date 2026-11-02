DROP TRIGGER IF EXISTS protect_biometric_attendance ON public.attendance_records;
DROP TRIGGER IF EXISTS reconcile_employee_biometric_mapping ON public.employees;
DROP FUNCTION IF EXISTS public.biometric_sync_overview();
DROP FUNCTION IF EXISTS public.ingest_attendance_punches(text,jsonb);
DROP FUNCTION IF EXISTS public.reconcile_employee_biometric_mapping();
DROP FUNCTION IF EXISTS public.recalculate_biometric_day(text,date);
DROP FUNCTION IF EXISTS public.protect_biometric_attendance();
COMMENT ON TABLE public.attendance_punches IS 'DEPRECATED: biometric attendance removed';
COMMENT ON COLUMN public.attendance_records.source IS 'DEPRECATED: biometric attendance removed';
COMMENT ON COLUMN public.attendance_records.biometric_conflict IS 'DEPRECATED: biometric attendance removed';
COMMENT ON COLUMN public.attendance_records.is_late IS 'DEPRECATED: biometric attendance removed';
COMMENT ON COLUMN public.employees.biometric_id IS 'DEPRECATED: biometric attendance removed';
DROP POLICY IF EXISTS "Own or HR attendance" ON public.attendance_records;
CREATE POLICY "Read attendance" ON public.attendance_records FOR SELECT TO authenticated USING (
  public.is_admin_staff(auth.uid())
  OR EXISTS (SELECT 1 FROM public.employees e WHERE e.id = employee_id AND e.user_id = auth.uid())
);