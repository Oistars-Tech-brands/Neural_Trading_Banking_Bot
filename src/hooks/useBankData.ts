import { useCallback, useEffect, useState } from 'react';
import { supabase, type Account, type Asset, type Customer, type Trade, type Transaction } from '@/lib/supabase';

export function useBankData() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [c, a, as, t, tx] = await Promise.all([
      supabase.from('customers').select('*').order('created_at', { ascending: true }),
      supabase.from('accounts').select('*'),
      supabase.from('assets').select('*').order('symbol'),
      supabase.from('trades').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('transactions').select('*').order('created_at', { ascending: false }).limit(200),
    ]);
    const firstError = c.error ?? a.error ?? as.error ?? t.error ?? tx.error;
    if (firstError) {
      setError(firstError.message);
      return;
    }
    setError(null);
    setCustomers(c.data ?? []);
    setAccounts(a.data ?? []);
    setAssets(as.data ?? []);
    setTrades(t.data ?? []);
    setTransactions(tx.data ?? []);
  }, []);

  useEffect(() => {
    refresh()
      .catch((e) => setError(e instanceof Error ? e.message : 'Failed to load data'))
      .finally(() => setLoading(false));
  }, [refresh]);

  const balanceFor = useCallback(
    (customerId: string) =>
      accounts
        .filter((a) => a.customer_id === customerId)
        .reduce((sum, a) => sum + Number(a.balance), 0),
    [accounts],
  );

  return {
    customers, accounts, assets, trades, transactions,
    loading, error, refresh, balanceFor,
  };
}
