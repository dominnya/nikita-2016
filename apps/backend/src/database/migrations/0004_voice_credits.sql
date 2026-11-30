-- Credits now come from voice time (10 per minute) instead of a free top-up below 1 500.
-- credited_minutes remembers how many voice minutes were already paid out, so each minute pays once.
-- Existing wallets start at 0: their whole voice history is paid out on the next read.
ALTER TABLE wallet DROP COLUMN bonuses;
ALTER TABLE wallet ADD COLUMN credited_minutes INTEGER NOT NULL DEFAULT 0;
