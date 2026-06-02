ALTER TABLE public.ghost_coo_crm
  ADD COLUMN IF NOT EXISTS patient_name text,
  ADD COLUMN IF NOT EXISTS primary_ailment text,
  ADD COLUMN IF NOT EXISTS prescription_duration text,
  ADD COLUMN IF NOT EXISTS instruction_video_link text,
  ADD COLUMN IF NOT EXISTS contact_name text,
  ADD COLUMN IF NOT EXISTS core_life_blocker text,
  ADD COLUMN IF NOT EXISTS networking_origin text,
  ADD COLUMN IF NOT EXISTS company_name text,
  ADD COLUMN IF NOT EXISTS sme_infrastructure_stack text,
  ADD COLUMN IF NOT EXISTS target_automation_goal text;

ALTER TABLE public.ghost_coo_crm
  ALTER COLUMN patient_name DROP NOT NULL,
  ALTER COLUMN primary_ailment DROP NOT NULL,
  ALTER COLUMN prescription_duration DROP NOT NULL,
  ALTER COLUMN instruction_video_link DROP NOT NULL,
  ALTER COLUMN contact_name DROP NOT NULL,
  ALTER COLUMN core_life_blocker DROP NOT NULL,
  ALTER COLUMN networking_origin DROP NOT NULL,
  ALTER COLUMN company_name DROP NOT NULL,
  ALTER COLUMN sme_infrastructure_stack DROP NOT NULL,
  ALTER COLUMN target_automation_goal DROP NOT NULL;