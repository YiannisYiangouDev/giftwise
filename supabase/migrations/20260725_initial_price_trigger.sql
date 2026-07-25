-- 20260725_initial_price_trigger.sql: Log initial price history automatically
-- =======================================================================

CREATE OR REPLACE FUNCTION log_initial_price_history()
RETURNS TRIGGER AS $$
DECLARE
  initial_price DECIMAL(10,2);
  extracted_store TEXT;
BEGIN
  -- 1. Decide which price to use (prefer current_best_price, fallback to target_price)
  IF NEW.current_best_price IS NOT NULL AND NEW.current_best_price > 0 THEN
    initial_price := NEW.current_best_price;
  ELSIF NEW.target_price IS NOT NULL AND NEW.target_price > 0 THEN
    initial_price := NEW.target_price;
  ELSE
    initial_price := NULL;
  END IF;

  -- 2. Extract store name from product URL if available
  IF NEW.product_url IS NOT NULL AND NEW.product_url <> '' THEN
    -- Try to match typical domain patterns (e.g. https://www.skroutz.cy/... -> skroutz.cy)
    extracted_store := substring(NEW.product_url from 'https?://(?:www\.)?([^/]+)');
    -- Clean trailing slashes or subdomains if any
    extracted_store := coalesce(extracted_store, 'Initial Import');
  ELSE
    extracted_store := 'Initial Import';
  END IF;

  -- 3. Insert record into price_history if a price was resolved
  IF initial_price IS NOT NULL THEN
    INSERT INTO price_history (item_id, price, checked_at, store_name)
    VALUES (NEW.id, initial_price, now(), extracted_store);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if it exists
DROP TRIGGER IF EXISTS trigger_log_initial_price_history ON wishlist_items;

-- Create trigger to run AFTER INSERT
CREATE TRIGGER trigger_log_initial_price_history
AFTER INSERT ON wishlist_items
FOR EACH ROW
EXECUTE FUNCTION log_initial_price_history();
