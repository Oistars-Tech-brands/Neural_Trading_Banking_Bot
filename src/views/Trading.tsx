import { useMemo, useState } from 'react';
import type { Customer, LiveQuote } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import { fmtMoney, fmtPrice, priceOf } from '@/lib/market';
import { Field, inputCls } from '@/components/Modal';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

interface Props {
  quotes: LiveQuote[];
  customers: Customer[];
  balanceFor: (id: string) => number;
  trades: {
    id: string;
    customer_id: string;
    asset_id: string;
    side: 'buy' | 'sell';
    quantity: number;
    price: number;
    created_at: string;
  }[];
  refresh: () => Promise<void>;
}

export default function Trading({ quotes, customers, balanceFor, trades, refresh }: Props) {
  const [customerId, setCustomerId] = useState('');
  const [assetId, setAssetId] = useState('');
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [qty, setQty] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const quote = quotes.find((q) => q.id === assetId) ?? null;
  const price = quote ? quote.price : 0;
  const quantity = Number(qty) || 0;
  const notional = price * quantity;
  const balance = customerId ? balanceFor(customerId) : 0;

  const insufficient = side === 'buy' ? notional > balance : quantity <= 0;

  const execute = async () => {
    if (!customerId || !quote || quantity <= 0) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase
        .from('trades')
        .insert({
          customer_id: customerId,
          asset_id: quote.id,
          side,
          quantity,
          price,
          status: 'executed',
        })
        .select()
        .maybeSingle();
      if (error) throw error;

      const delta = side === 'buy' ? -notional : notional;
      const newBalance = Math.max(0, balance + delta);
      const { error: accErr } = await supabase
        .from('accounts')
        .update({ balance: newBalance })
        .eq('customer_id', customerId)
        .eq('currency', 'USD');
      if (accErr) throw accErr;

      await supabase.from('transactions').insert({
        customer_id: customerId,
        kind: 'settlement',
        amount: delta,
        currency: 'USD',
        description: `${side === 'buy' ? 'Bought' : 'Sold'} ${quantity} ${quote.symbol} @ ${fmtPrice(price)}`,
      });

      await refresh();
      setFeedback({
        ok: true,
        msg: `${side === 'buy' ? 'Bought' : 'Sold'} ${quantity} ${quote.symbol} for ${fmtMoney(notional)}`,
      });
    } catch (e) {
      setFeedback({
        ok: false,
        msg: e instanceof Error ? e.message : 'Trade failed. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const blotter = useMemo(
    () =>
      trades.map((t) => {
        const c = customers.find((c) => c.id === t.customer_id);
        const q = quotes.find((q) => q.id === t.asset_id);
        return { ...t, customerName: c?.full_name ?? 'Unknown', symbol: q?.symbol ?? '—' };
      }),
    [trades, customers, quotes],
  );

  return (
    <div className="animate-fade-up grid grid-cols-1 gap-6 xl:grid-cols-3">
      <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
        <h2 className="mb-5 font-semibold">Order ticket</h2>

        <div className="space-y-4">
          <Field label="Customer">
            <select className={inputCls} value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Select customer…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.full_name} — {fmtMoney(balanceFor(c.id))}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Asset">
              <select className={inputCls} value={assetId} onChange={(e) => setAssetId(e.target.value)}>
                <option value="">Select asset…</option>
                {quotes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.symbol} — {q.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Quantity">
              <input
                type="number"
                min={0}
                step="any"
                className={inputCls}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(['buy', 'sell'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setSide(s)}
                className={`rounded-lg border py-2.5 text-sm font-semibold uppercase tracking-wide transition ${
                  side === s
                    ? s === 'buy'
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                      : 'border-rose-500 bg-rose-500/15 text-rose-400'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/20'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-400">Market price</span>
              <span className="tabular">
                {quote ? fmtPrice(price) : '—'}
              </span>
            </div>
            <div className="mt-1.5 flex justify-between">
              <span className="text-slate-400">Notional</span>
              <span className="tabular font-semibold">{fmtMoney(notional)}</span>
            </div>
            {customerId && (
              <div className="mt-1.5 flex justify-between">
                <span className="text-slate-400">Balance after</span>
                <span className={`tabular ${side === 'buy' ? notional > balance ? 'text-rose-400' : '' : ''}`}>
                  {fmtMoney(side === 'buy' ? Math.max(0, balance - notional) : balance + notional)}
                </span>
              </div>
            )}
          </div>

          {feedback && (
            <p
              className={`rounded-lg border px-3 py-2 text-sm ${
                feedback.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}
            >
              {feedback.msg}
            </p>
          )}

          <button
            onClick={execute}
            disabled={!customerId || !quote || quantity <= 0 || submitting || insufficient}
            className={`flex w-full items-center justify-center gap-2 rounded-lg py-3 text-sm font-bold uppercase tracking-wide text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
              side === 'buy' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            {submitting ? 'Executing…' : `${side} ${quantity || 0} ${quote?.symbol ?? ''}`}
            {side === 'buy' ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
          </button>
        </div>
      </div>

      <div className="xl:col-span-2 space-y-6">
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
          <h2 className="mb-4 font-semibold">Market board</h2>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {quotes.map((q) => (
              <button
                key={q.id}
                onClick={() => setAssetId(q.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  assetId === q.id
                    ? 'border-cyan-500/50 bg-cyan-500/10'
                    : 'border-white/5 bg-white/[0.03] hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{q.symbol}</span>
                  <span
                    className={`text-[11px] ${q.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
                  >
                    {q.changePct >= 0 ? '+' : ''}
                    {q.changePct.toFixed(2)}%
                  </span>
                </div>
                <p className="tabular mt-0.5 text-sm text-slate-300">{fmtPrice(q.price)}</p>
                <p className="mt-0.5 truncate text-[11px] capitalize text-slate-500">{q.asset_class}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
            <h2 className="font-semibold">Trade blotter</h2>
            <span className="text-xs text-slate-500">{blotter.length} executions</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-slate-400">
                <th className="px-5 py-2.5 font-medium">Time</th>
                <th className="px-5 py-2.5 font-medium">Customer</th>
                <th className="px-5 py-2.5 font-medium">Asset</th>
                <th className="px-5 py-2.5 font-medium">Side</th>
                <th className="px-5 py-2.5 text-right font-medium">Qty</th>
                <th className="px-5 py-2.5 text-right font-medium">Value</th>
              </tr>
            </thead>
            <tbody>
              {blotter.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-500">
                    No executions yet.
                  </td>
                </tr>
              )}
              {blotter.slice(0, 15).map((t) => (
                <tr key={t.id} className="border-b border-white/5 last:border-0">
                  <td className="tabular px-5 py-2.5 text-slate-400">
                    {new Date(t.created_at).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="px-5 py-2.5">{t.customerName}</td>
                  <td className="px-5 py-2.5 font-medium">{t.symbol}</td>
                  <td className="px-5 py-2.5">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        t.side === 'buy' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {t.side}
                    </span>
                  </td>
                  <td className="tabular px-5 py-2.5 text-right">{t.quantity}</td>
                  <td className="tabular px-5 py-2.5 text-right font-medium">
                    {fmtMoney(t.quantity * t.price)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
