-- Manual payments (Easypaisa / bank transfer) replace Safepay card payments.
-- Flow: order placed (unpaid, due by payment_due_at) -> customer submits transaction ID (payment_claimed_at)
--       -> admin checks their account and confirms (paid, paid_at) or rejects (claim cleared).

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_reference  TEXT,         -- transaction ID the customer entered
  ADD COLUMN IF NOT EXISTS payment_sender     TEXT,         -- optional: name / number the money was sent from
  ADD COLUMN IF NOT EXISTS payment_claimed_at TIMESTAMPTZ,  -- when the customer said they paid
  ADD COLUMN IF NOT EXISTS payment_due_at     TIMESTAMPTZ,  -- unpaid + unclaimed after this -> released back to stock
  ADD COLUMN IF NOT EXISTS paid_at            TIMESTAMPTZ;  -- when the admin confirmed the money arrived

-- New orders must say how they're paid; the old 'card' default no longer applies.
ALTER TABLE orders ALTER COLUMN payment_method DROP DEFAULT;

-- The same transaction ID can't be used to "pay" two orders.
CREATE UNIQUE INDEX IF NOT EXISTS uniq_orders_payment_reference
  ON orders (payment_method, lower(payment_reference))
  WHERE payment_reference IS NOT NULL;

-- The expiry job looks these up every 10 minutes.
CREATE INDEX IF NOT EXISTS idx_orders_awaiting_payment
  ON orders (payment_due_at)
  WHERE status = 'pending' AND payment_status = 'unpaid';
