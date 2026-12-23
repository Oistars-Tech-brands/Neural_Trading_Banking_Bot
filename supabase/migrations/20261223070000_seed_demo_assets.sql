/*
# Seed demo market assets

Adds a small set of synthetic trading instruments for a clean development
installation. These values are for demonstration only and are not live market
quotes. Existing rows are updated on symbol to keep the migration idempotent.
*/

INSERT INTO assets (symbol, name, asset_class, base_price)
VALUES
  ('AAPL', 'Apple Inc.', 'stock', 189.42),
  ('NVDA', 'NVIDIA Corporation', 'stock', 875.28),
  ('BTC', 'Bitcoin', 'crypto', 67840.00),
  ('ETH', 'Ethereum', 'crypto', 3521.64),
  ('EUR/USD', 'Euro / US Dollar', 'forex', 1.0842),
  ('XAU', 'Gold', 'commodity', 2325.40),
  ('SPX', 'S&P 500 Index', 'index', 5234.18)
ON CONFLICT (symbol) DO UPDATE
SET
  name = EXCLUDED.name,
  asset_class = EXCLUDED.asset_class,
  base_price = EXCLUDED.base_price;
