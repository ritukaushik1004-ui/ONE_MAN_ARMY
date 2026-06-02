ALTER TABLE public.ghost_coo_crm
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS last_contacted_at timestamptz NOT NULL DEFAULT now();