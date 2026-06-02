
CREATE TABLE public.ghost_coo_crm (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_profile text NOT NULL,
  column_id text NOT NULL,
  fields jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ghost_coo_crm_profile_idx ON public.ghost_coo_crm (business_profile, created_at DESC);

ALTER TABLE public.ghost_coo_crm ENABLE ROW LEVEL SECURITY;

-- Demo workspace: no auth in the app, so allow anon access.
CREATE POLICY "Public read ghost_coo_crm"
  ON public.ghost_coo_crm FOR SELECT
  USING (true);

CREATE POLICY "Public insert ghost_coo_crm"
  ON public.ghost_coo_crm FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Public update ghost_coo_crm"
  ON public.ghost_coo_crm FOR UPDATE
  USING (true) WITH CHECK (true);

CREATE POLICY "Public delete ghost_coo_crm"
  ON public.ghost_coo_crm FOR DELETE
  USING (true);
