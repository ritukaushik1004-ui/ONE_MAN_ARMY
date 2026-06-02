
CREATE TABLE public.ghost_coo_ledger (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  subscriber_id UUID NOT NULL,
  business_profile TEXT NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('credit','debit')),
  amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  party_name TEXT,
  description TEXT,
  accounting_head TEXT,
  gst_applicable BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ghost_coo_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Subscribers select own ledger" ON public.ghost_coo_ledger
  FOR SELECT USING (auth.uid() = subscriber_id);
CREATE POLICY "Subscribers insert own ledger" ON public.ghost_coo_ledger
  FOR INSERT WITH CHECK (auth.uid() = subscriber_id);
CREATE POLICY "Subscribers update own ledger" ON public.ghost_coo_ledger
  FOR UPDATE USING (auth.uid() = subscriber_id);
CREATE POLICY "Subscribers delete own ledger" ON public.ghost_coo_ledger
  FOR DELETE USING (auth.uid() = subscriber_id);

CREATE INDEX idx_ghost_coo_ledger_subscriber ON public.ghost_coo_ledger(subscriber_id, created_at DESC);

CREATE TRIGGER trg_ghost_coo_ledger_updated_at
  BEFORE UPDATE ON public.ghost_coo_ledger
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
