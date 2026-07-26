-- Migration: Add database health check constraints and ENUM type
-- ==============================================================

-- 1. Create native ENUM for wishlist item statuses
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'wishlist_item_status') THEN
    CREATE TYPE wishlist_item_status AS ENUM ('wanted', 'claimed', 'purchased', 'received');
  END IF;
END$$;

-- 2. Convert status column type in wishlist_items to the new ENUM
ALTER TABLE wishlist_items 
  ALTER COLUMN status TYPE wishlist_item_status 
  USING status::wishlist_item_status;

-- 3. Add logical range check constraint on recipient budgets
ALTER TABLE recipients
  DROP CONSTRAINT IF EXISTS chk_recipient_budget;
ALTER TABLE recipients
  ADD CONSTRAINT chk_recipient_budget CHECK (budget_max >= budget_min);

-- 4. Add uppercase ISO check constraint on wishlist item currency
ALTER TABLE wishlist_items
  DROP CONSTRAINT IF EXISTS chk_wishlist_items_currency;
ALTER TABLE wishlist_items
  ADD CONSTRAINT chk_wishlist_items_currency CHECK (length(currency) = 3 AND currency = upper(currency));
