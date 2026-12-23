/*
# Add payout destination to customers

1. Plain-English summary
   Customers can now have a payout destination — the external bank account
   (or other destination) where cash withdrawals are sent. Staff can set or
   change it from the customer edit form, and it is shown in the customer
   detail drawer.

2. Modified Tables
   - `customers`: new nullable text column `payout_destination`.
     Nullable on purpose: existing and new customers simply have no payout
     destination until staff record one.

3. Security
   - No policy changes. RLS stays as-is; the table-wide CRUD grants already
     cover the new column.

4. Notes
   - Idempotent via IF NOT EXISTS; safe to re-run.
*/

ALTER TABLE customers ADD COLUMN IF NOT EXISTS payout_destination text;
