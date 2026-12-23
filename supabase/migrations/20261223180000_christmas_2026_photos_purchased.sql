-- 20261223180000: gift photos and "bought" marker for Christmas 2026
-- Additive only. Both columns are nullable; existing rows are unaffected.

ALTER TABLE public.christmas_2026_items
  ADD COLUMN IF NOT EXISTS image_url TEXT
    CHECK (image_url IS NULL OR (image_url ~ '^https://' AND char_length(image_url) <= 2048)),
  ADD COLUMN IF NOT EXISTS purchased_at TIMESTAMPTZ;
