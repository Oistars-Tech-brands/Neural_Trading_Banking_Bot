/*
# Atomic customer cash movements

Moves a USD balance and creates its ledger entry in one PostgreSQL
transaction. A customer with no USD account may receive a deposit, while
withdrawals require an existing account with sufficient funds.
*/

CREATE OR REPLACE FUNCTION move_customer_cash(
  p_customer_id uuid,
  p_kind text,
  p_amount numeric,
  p_description text DEFAULT NULL
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_balance numeric(18,2);
  v_delta numeric(18,2);
  v_payout_destination text;
BEGIN
  IF p_kind NOT IN ('deposit', 'withdrawal') THEN
    RAISE EXCEPTION 'Invalid cash movement kind';
  END IF;

  IF p_amount IS NULL OR p_amount < 0.01 OR p_amount <> round(p_amount, 2) THEN
    RAISE EXCEPTION 'Cash movement amount must be positive and have at most two decimal places';
  END IF;

  SELECT payout_destination
  INTO v_payout_destination
  FROM customers
  WHERE id = p_customer_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Customer not found';
  END IF;

  IF p_kind = 'withdrawal'
     AND (v_payout_destination IS NULL OR btrim(v_payout_destination) = '') THEN
    RAISE EXCEPTION 'Payout destination is required';
  END IF;

  v_delta := CASE WHEN p_kind = 'deposit' THEN p_amount ELSE -p_amount END;

  SELECT balance
  INTO v_balance
  FROM accounts
  WHERE customer_id = p_customer_id AND currency = 'USD'
  FOR UPDATE;

  IF NOT FOUND THEN
    IF p_kind = 'withdrawal' THEN
      RAISE EXCEPTION 'Insufficient balance';
    END IF;

    INSERT INTO accounts (customer_id, currency, balance)
    VALUES (p_customer_id, 'USD', p_amount)
    ON CONFLICT (customer_id, currency)
    DO UPDATE
    SET balance = accounts.balance + EXCLUDED.balance
    RETURNING accounts.balance INTO v_balance;
  ELSE
    IF p_kind = 'withdrawal' AND p_amount > v_balance THEN
      RAISE EXCEPTION 'Insufficient balance';
    END IF;

    v_balance := v_balance + v_delta;

    UPDATE accounts
    SET balance = v_balance
    WHERE customer_id = p_customer_id AND currency = 'USD';
  END IF;

  INSERT INTO transactions (
    customer_id,
    kind,
    amount,
    currency,
    description
  )
  VALUES (
    p_customer_id,
    p_kind,
    v_delta,
    'USD',
    p_description
  );

  RETURN v_balance;
END;
$$;

GRANT EXECUTE ON FUNCTION move_customer_cash(uuid, text, numeric, text) TO anon, authenticated;
