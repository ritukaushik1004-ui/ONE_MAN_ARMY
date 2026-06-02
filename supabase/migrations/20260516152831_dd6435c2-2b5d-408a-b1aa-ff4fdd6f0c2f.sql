
-- 1. Add new columns (nullable to allow backfill)
ALTER TABLE public.ghost_coo_crm
  ADD COLUMN client_name text,
  ADD COLUMN client_email text,
  ADD COLUMN pipeline_stage text,
  ADD COLUMN custom_metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

-- 2. Backfill from existing fields/column_id
UPDATE public.ghost_coo_crm
SET
  custom_metadata = COALESCE(fields, '{}'::jsonb),
  pipeline_stage = COALESCE(column_id, 'intake'),
  client_name = COALESCE(
    fields->>'patient_name',
    fields->>'contact_name',
    fields->>'company_name',
    fields->>'client_name',
    'Unnamed'
  ),
  client_email = COALESCE(
    fields->>'email',
    fields->>'client_email',
    fields->>'contact_email'
  );

-- 3. Enforce NOT NULL on required fields
ALTER TABLE public.ghost_coo_crm
  ALTER COLUMN client_name SET NOT NULL,
  ALTER COLUMN pipeline_stage SET NOT NULL;

-- 4. Drop old columns
ALTER TABLE public.ghost_coo_crm
  DROP COLUMN fields,
  DROP COLUMN column_id;
