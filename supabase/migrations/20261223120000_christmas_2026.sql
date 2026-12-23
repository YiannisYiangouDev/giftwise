-- 20261223120000: Christmas 2026 family wishlists
-- Additive only. No drops, no alters to existing tables.

CREATE TABLE IF NOT EXISTS public.christmas_2026_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  owner_name TEXT NOT NULL,
  product_name TEXT NOT NULL CHECK (char_length(product_name) BETWEEN 1 AND 200),
  product_url TEXT CHECK (product_url IS NULL OR product_url ~ '^https?://'),
  price_eur NUMERIC(10,2) CHECK (price_eur IS NULL OR (price_eur >= 0 AND price_eur <= 100000)),
  note TEXT CHECK (note IS NULL OR char_length(note) <= 500),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high')),
  claimed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  claimed_by_name TEXT,
  claimed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_xmas26_user ON christmas_2026_items(user_id);
CREATE INDEX IF NOT EXISTS idx_xmas26_claimed ON christmas_2026_items(claimed_by);

ALTER TABLE public.christmas_2026_items ENABLE ROW LEVEL SECURITY;

-- Zero client-role policies: anon/authenticated PostgREST access sees nothing.
-- All access is via Next.js API routes using the service-role key.
DROP POLICY IF EXISTS "xmas26_service_only" ON public.christmas_2026_items;
CREATE POLICY "xmas26_service_only" ON public.christmas_2026_items
  FOR ALL TO service_role USING (true) WITH CHECK (true);
