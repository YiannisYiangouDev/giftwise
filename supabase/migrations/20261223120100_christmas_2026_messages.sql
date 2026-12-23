-- 20261223120100: Christmas 2026 family message board (welcome messages)
-- Additive only. Pairs with 20261223120000_christmas_2026.sql.

CREATE TABLE IF NOT EXISTS public.christmas_2026_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_xmas26_msg_created ON christmas_2026_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_xmas26_msg_user ON christmas_2026_messages(user_id);

ALTER TABLE public.christmas_2026_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "xmas26_msg_service_only" ON public.christmas_2026_messages;
CREATE POLICY "xmas26_msg_service_only" ON public.christmas_2026_messages
  FOR ALL TO service_role USING (true) WITH CHECK (true);
