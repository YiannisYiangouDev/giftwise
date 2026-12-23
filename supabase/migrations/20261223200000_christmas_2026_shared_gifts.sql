-- 20261223200000: several people can share the cost of a Christmas 2026 gift
-- Additive only. Existing gifts and claims are unaffected.

ALTER TABLE public.christmas_2026_items
  ADD COLUMN IF NOT EXISTS share_open BOOLEAN NOT NULL DEFAULT false;

-- People who joined the claimer. The claimer stays in christmas_2026_items.claimed_by.
CREATE TABLE IF NOT EXISTS public.christmas_2026_shares (
  item_id UUID NOT NULL REFERENCES public.christmas_2026_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (item_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_xmas26_shares_user ON public.christmas_2026_shares(user_id);

ALTER TABLE public.christmas_2026_shares ENABLE ROW LEVEL SECURITY;

-- Same rule as the gifts table: only the API routes (service role) can read or write.
CREATE POLICY "xmas26_shares_service_only" ON public.christmas_2026_shares
  FOR ALL TO service_role USING (true) WITH CHECK (true);
