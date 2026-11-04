ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS gender text CHECK (gender IN ('female','male','other'));

CREATE OR REPLACE FUNCTION public.block_ml_for_non_female()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.menstrual_leave_eligible AND COALESCE(NEW.gender,'') <> 'female' THEN
    NEW.menstrual_leave_eligible := false;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_block_ml_for_non_female ON public.employees;
CREATE TRIGGER trg_block_ml_for_non_female BEFORE INSERT OR UPDATE ON public.employees
FOR EACH ROW EXECUTE FUNCTION public.block_ml_for_non_female();
UPDATE public.employees SET menstrual_leave_eligible = false WHERE menstrual_leave_eligible AND COALESCE(gender,'') <> 'female';