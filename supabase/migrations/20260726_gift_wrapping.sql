-- Migration: Add gift wrapping & card message fields to wishlist_items
-- ====================================================================

ALTER TABLE wishlist_items ADD COLUMN IF NOT EXISTS is_wrapped BOOLEAN DEFAULT FALSE;
ALTER TABLE wishlist_items ADD COLUMN IF NOT EXISTS wrap_style TEXT DEFAULT NULL;
ALTER TABLE wishlist_items ADD COLUMN IF NOT EXISTS card_message TEXT DEFAULT NULL;
