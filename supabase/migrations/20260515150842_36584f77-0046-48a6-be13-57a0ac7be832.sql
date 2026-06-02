
-- 1. profiles table
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  business_profile text NOT NULL CHECK (business_profile IN ('therapist','service_provider','coach_consultant')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- handle_new_user trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  bp text;
BEGIN
  bp := NEW.raw_user_meta_data->>'business_profile';
  IF bp IS NULL OR bp NOT IN ('therapist','service_provider','coach_consultant') THEN
    bp := 'therapist';
  END IF;
  INSERT INTO public.profiles (id, business_profile) VALUES (NEW.id, bp);
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. ghost_coo_crm: add user_id and per-user RLS
ALTER TABLE public.ghost_coo_crm ADD COLUMN user_id uuid;
CREATE INDEX ghost_coo_crm_user_idx ON public.ghost_coo_crm (user_id, created_at DESC);

DROP POLICY IF EXISTS "Public delete ghost_coo_crm" ON public.ghost_coo_crm;
DROP POLICY IF EXISTS "Public insert ghost_coo_crm" ON public.ghost_coo_crm;
DROP POLICY IF EXISTS "Public read ghost_coo_crm" ON public.ghost_coo_crm;
DROP POLICY IF EXISTS "Public update ghost_coo_crm" ON public.ghost_coo_crm;

CREATE POLICY "Users select own crm" ON public.ghost_coo_crm FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own crm" ON public.ghost_coo_crm FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own crm" ON public.ghost_coo_crm FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own crm" ON public.ghost_coo_crm FOR DELETE USING (auth.uid() = user_id);
