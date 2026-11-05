ALTER TABLE public.company_settings ADD COLUMN IF NOT EXISTS logo_data text;
ALTER TABLE public.company_settings ADD CONSTRAINT company_logo_size CHECK (logo_data IS NULL OR (length(logo_data) <= 400000 AND logo_data LIKE 'data:image/%'));
CREATE OR REPLACE FUNCTION public.get_company_logo() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT logo_data FROM public.company_settings WHERE id = 1 $$;
GRANT EXECUTE ON FUNCTION public.get_company_logo() TO anon, authenticated;