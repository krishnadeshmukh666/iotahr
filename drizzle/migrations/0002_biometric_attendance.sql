ALTER TABLE public.employees ADD COLUMN biometric_id text UNIQUE;
ALTER TABLE public.employees ADD CONSTRAINT employees_biometric_id_valid CHECK (biometric_id IS NULL OR (length(btrim(biometric_id)) BETWEEN 1 AND 100 AND biometric_id = btrim(biometric_id)));
ALTER TABLE public.attendance_records ADD COLUMN source text NOT NULL DEFAULT 'manual', ADD COLUMN biometric_conflict boolean NOT NULL DEFAULT false, ADD COLUMN is_late boolean NOT NULL DEFAULT false;
ALTER TABLE public.attendance_records ADD CONSTRAINT attendance_source_valid CHECK (source IN ('manual','biometric'));
CREATE TABLE public.attendance_punches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), device_serial text NOT NULL, biometric_id text NOT NULL,
 punch_time timestamptz NOT NULL, raw jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT attendance_punches_unique UNIQUE(device_serial, biometric_id, punch_time)
);
GRANT SELECT ON public.attendance_punches TO authenticated;
GRANT ALL ON public.attendance_punches TO service_role;
ALTER TABLE public.attendance_punches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "HR reads biometric punches" ON public.attendance_punches FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'hr_admin'));
CREATE INDEX attendance_punches_employee_time ON public.attendance_punches(biometric_id,punch_time);
DROP POLICY "Read attendance" ON public.attendance_records;
CREATE POLICY "Own or HR attendance" ON public.attendance_records FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'hr_admin') OR EXISTS (SELECT 1 FROM public.employees e WHERE e.id=employee_id AND e.user_id=auth.uid()));
CREATE OR REPLACE FUNCTION public.protect_biometric_attendance() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF current_user NOT IN ('postgres','service_role','supabase_admin') THEN
  IF TG_OP='INSERT' THEN
   NEW.source := 'manual'; NEW.biometric_conflict := false;
  ELSE
   IF NEW.source IS DISTINCT FROM OLD.source OR NEW.biometric_conflict IS DISTINCT FROM OLD.biometric_conflict THEN RAISE EXCEPTION 'Biometric metadata is managed by ingestion'; END IF;
   IF NEW.in_time IS DISTINCT FROM OLD.in_time OR NEW.out_time IS DISTINCT FROM OLD.out_time OR NEW.status IS DISTINCT FROM OLD.status OR NEW.regularized IS DISTINCT FROM OLD.regularized OR NEW.regularization_reason IS DISTINCT FROM OLD.regularization_reason THEN
    NEW.source := 'manual'; NEW.regularized := true;
   END IF;
  END IF;
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER protect_biometric_attendance BEFORE INSERT OR UPDATE ON public.attendance_records FOR EACH ROW EXECUTE FUNCTION public.protect_biometric_attendance();
CREATE OR REPLACE FUNCTION public.recalculate_biometric_day(_biometric text, _day date) RETURNS void LANGUAGE plpgsql SET search_path=public AS $$
DECLARE emp uuid; t timestamptz; first_punch timestamptz; last_punch timestamptz; checkout timestamptz;
BEGIN
 PERFORM pg_advisory_xact_lock(712601);
 SELECT id INTO emp FROM public.employees WHERE biometric_id=_biometric;
 IF emp IS NULL THEN RETURN; END IF;
 FOR t IN SELECT DISTINCT punch_time FROM public.attendance_punches WHERE biometric_id=_biometric AND punch_time >= (_day::timestamp AT TIME ZONE 'Asia/Kolkata') AND punch_time < ((_day+1)::timestamp AT TIME ZONE 'Asia/Kolkata') ORDER BY punch_time LOOP
  IF last_punch IS NULL OR t-last_punch >= interval '1 minute' THEN
   first_punch := coalesce(first_punch,t); last_punch := t;
  END IF;
 END LOOP;
 IF first_punch IS NULL THEN RETURN; END IF;
 checkout := CASE WHEN last_punch-first_punch >= interval '5 minutes' THEN last_punch ELSE NULL END;
 INSERT INTO public.attendance_records(employee_id,work_date,in_time,out_time,status,source,is_late)
 VALUES(emp,_day,first_punch,checkout,'present','biometric',(first_punch AT TIME ZONE 'Asia/Kolkata')::time > time '11:00')
 ON CONFLICT(employee_id,work_date) DO UPDATE SET
 in_time=CASE WHEN attendance_records.source='biometric' AND NOT attendance_records.regularized THEN EXCLUDED.in_time ELSE attendance_records.in_time END,
 out_time=CASE WHEN attendance_records.source='biometric' AND NOT attendance_records.regularized THEN EXCLUDED.out_time ELSE attendance_records.out_time END,
 status=CASE WHEN attendance_records.source='biometric' AND NOT attendance_records.regularized THEN EXCLUDED.status ELSE attendance_records.status END,
 is_late=CASE WHEN attendance_records.source='biometric' AND NOT attendance_records.regularized THEN EXCLUDED.is_late ELSE attendance_records.is_late END,
 biometric_conflict=attendance_records.source<>'biometric' OR attendance_records.regularized;
END; $$;
REVOKE ALL ON FUNCTION public.recalculate_biometric_day(text,date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.recalculate_biometric_day(text,date) TO service_role;
CREATE OR REPLACE FUNCTION public.ingest_attendance_punches(_device text,_punches jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path=public AS $$
DECLARE saved integer; affected record;
BEGIN
 PERFORM pg_advisory_xact_lock(712601);
 IF length(_device) NOT BETWEEN 1 AND 100 OR jsonb_typeof(_punches)<>'array' OR jsonb_array_length(_punches) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Invalid batch'; END IF;
 INSERT INTO public.attendance_punches(device_serial,biometric_id,punch_time,raw)
 SELECT _device,p->>'biometric_id',(p->>'punch_time')::timestamptz,coalesce(p->'raw','{}'::jsonb) FROM jsonb_array_elements(_punches) p
 ON CONFLICT(device_serial,biometric_id,punch_time) DO NOTHING;
 GET DIAGNOSTICS saved=ROW_COUNT;
 FOR affected IN SELECT DISTINCT p->>'biometric_id' AS biometric_id,((p->>'punch_time')::timestamptz AT TIME ZONE 'Asia/Kolkata')::date AS day FROM jsonb_array_elements(_punches) p LOOP
  PERFORM public.recalculate_biometric_day(affected.biometric_id,affected.day);
 END LOOP;
 RETURN jsonb_build_object('received',jsonb_array_length(_punches),'saved',saved);
END; $$;
REVOKE ALL ON FUNCTION public.ingest_attendance_punches(text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_attendance_punches(text,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.reconcile_employee_biometric_mapping() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE day date;
BEGIN
 IF NEW.biometric_id IS NOT NULL AND (TG_OP='INSERT' OR NEW.biometric_id IS DISTINCT FROM OLD.biometric_id) THEN
  FOR day IN SELECT DISTINCT (punch_time AT TIME ZONE 'Asia/Kolkata')::date FROM public.attendance_punches WHERE biometric_id=NEW.biometric_id LOOP
   PERFORM public.recalculate_biometric_day(NEW.biometric_id,day);
  END LOOP;
 END IF;
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.reconcile_employee_biometric_mapping() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER reconcile_employee_biometric_mapping AFTER INSERT OR UPDATE OF biometric_id ON public.employees FOR EACH ROW EXECUTE FUNCTION public.reconcile_employee_biometric_mapping();
CREATE OR REPLACE FUNCTION public.biometric_sync_overview() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT (public.has_role(auth.uid(),'super_admin') OR public.has_role(auth.uid(),'hr_admin')) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 RETURN jsonb_build_object('last_sync',(SELECT max(created_at) FROM public.attendance_punches),'newest_punch',(SELECT max(punch_time) FROM public.attendance_punches),'unmatched',coalesce((SELECT jsonb_agg(x) FROM (SELECT p.biometric_id,p.device_serial,count(*) AS punches,max(p.punch_time) AS latest FROM public.attendance_punches p WHERE NOT EXISTS(SELECT 1 FROM public.employees e WHERE e.biometric_id=p.biometric_id) GROUP BY p.biometric_id,p.device_serial ORDER BY max(p.punch_time) DESC LIMIT 200) x),'[]'::jsonb));
END; $$;
REVOKE ALL ON FUNCTION public.biometric_sync_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.biometric_sync_overview() TO authenticated;