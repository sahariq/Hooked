-- Hooked delivers within Pakistan only. Remove the other countries so checkout (and the API)
-- can't take an order for them, and drop the foreign currencies that only those countries used.
-- Past orders keep their own country_code / display_currency snapshot, so nothing else changes.
DELETE FROM countries WHERE code <> 'PK';
DELETE FROM currency_rates WHERE code <> 'PKR';
