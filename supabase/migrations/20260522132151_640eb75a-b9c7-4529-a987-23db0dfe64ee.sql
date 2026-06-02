
-- Brand voice configuration (one per user)
CREATE TABLE public.ghost_coo_brand_voice (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  subscriber_email text,
  voice_archetype text NOT NULL DEFAULT 'Nurturing Healer',
  banned_words text[] NOT NULL DEFAULT '{}',
  greenlight_words text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ghost_coo_brand_voice ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own brand voice" ON public.ghost_coo_brand_voice
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own brand voice" ON public.ghost_coo_brand_voice
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own brand voice" ON public.ghost_coo_brand_voice
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own brand voice" ON public.ghost_coo_brand_voice
  FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER trg_brand_voice_updated_at
BEFORE UPDATE ON public.ghost_coo_brand_voice
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Content vault (archive of generated copy)
CREATE TABLE public.ghost_coo_content_vault (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  subscriber_email text,
  business_profile text,
  anchor text NOT NULL,
  theme text,
  theme_mix text,
  instagram text,
  linkedin text,
  blog text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ghost_coo_content_vault ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own content vault" ON public.ghost_coo_content_vault
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own content vault" ON public.ghost_coo_content_vault
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own content vault" ON public.ghost_coo_content_vault
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own content vault" ON public.ghost_coo_content_vault
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_content_vault_user_created ON public.ghost_coo_content_vault(user_id, created_at DESC);
