import { useMemo } from 'react';
import type { LiveQuote, Trade, Transaction } from '@/lib/supabase';
import { fmtMoney, fmtPrice } from '@/lib/market';

interface Props {
  customerId: string;
  trades: Trade[];
  transactions: Transaction[];
  quotes: LiveQuote[];
  balance: number;
}

const DONUT_COLORS = ['#22d3ee', '#34d399', '#fbbf24', '#f87171', '#818cf8', '#94a3b8'];

export default function PortfolioPanel({ customerId, trades, transactions, quotes, balance }: Props) {
  const { series, allocation, holdingsValue } = useMemo(() => {
    const priceOf = (assetId: string) =>
      quotes.find((q) => q.id === assetId)?.price ?? 0;

    const myTrades = trades
      .filter((t) => t.customer_id === customerId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
    const myTx = transactions
      .filter((t) => t.customer_id === customerId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));

    // Cash flows come from the ledger (deposits, withdrawals, trade settlements),
    // holdings from trades — counting both sources would double the effect of a trade.
    const cashStart = balance - myTx.reduce((s, t) => s + Number(t.amount), 0);

    const holdings = new Map<string, number>();
    let cash = cashStart;

    type Event = { time: string; kind: 'trade'; trade: Trade } | { time: string; kind: 'tx'; tx: Transaction };
    const events: Event[] = [
      ...myTrades.map((trade) => ({ time: trade.created_at, kind: 'trade' as const, trade })),
      ...myTx.map((tx) => ({ time: tx.created_at, kind: 'tx' as const, tx })),
    ].sort((a, b) => a.time.localeCompare(b.time));

    const points: { time: string; value: number }[] = [
      { time: events[0]?.time ?? new Date().toISOString(), value: cashStart },
    ];

    for (const e of events) {
      if (e.kind === 'tx') {
        cash += Number(e.tx.amount);
      } else {
        const t = e.trade;
        const qty = Number(t.quantity);
        const cur = holdings.get(t.asset_id) ?? 0;
        holdings.set(t.asset_id, t.side === 'buy' ? cur + qty : cur - qty);
      }
      let value = cash;
      holdings.forEach((qty, id) => {
        value += qty * priceOf(id);
      });
      points.push({ time: e.time, value });
    }

    const alloc: { label: string; value: number; color: string }[] = [];
    let i = 0;
    holdings.forEach((qty, id) => {
      if (qty <= 0) return;
      const q = quotes.find((qq) => qq.id === id);
      alloc.push({
        label: q?.symbol ?? 'Unknown',
        value: qty * priceOf(id),
        color: DONUT_COLORS[i % DONUT_COLORS.length],
      });
      i += 1;
    });
    if (balance > 0) alloc.push({ label: 'Cash', value: balance, color: DONUT_COLORS[DONUT_COLORS.length - 1] });
    alloc.sort((a, b) => b.value - a.value);

    return { series: points, allocation: alloc, holdingsValue: alloc.reduce((s, a) => s + a.value, 0) };
  }, [customerId, trades, transactions, quotes, balance]);

  const total = allocation.reduce((s, a) => s + a.value, 0);

  // Line chart geometry
  const W = 320;
  const H = 110;
  const values = series.map((p) => p.value);
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const range = max - min || 1;
  const path = series
    .map((p, idx) => {
      const x = series.length > 1 ? (idx / (series.length - 1)) * W : W / 2;
      const y = H - ((p.value - min) / range) * (H - 8) - 4;
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const areaPath = `${path} L ${W},${H} L 0,${H} Z`;

  // Donut geometry
  const R = 42;
  const C = 2 * Math.PI * R;
  let offset = 0;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Portfolio value over time
          </p>
          <p className="tabular text-sm font-semibold text-cyan-300">{fmtMoney(holdingsValue)}</p>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="h-28 w-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id="portfolioFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill="url(#portfolioFill)" />
          <path d={path} fill="none" stroke="#22d3ee" strokeWidth="2" />
        </svg>
        <p className="text-[11px] text-slate-500">
          Reconstructed from {series.length - 1} recorded events, valued at live market prices.
        </p>
      </div>

      <div>
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-400">
          Asset allocation
        </p>
        {total === 0 ? (
          <p className="text-sm text-slate-500">No holdings yet.</p>
        ) : (
          <div className="flex items-center gap-5">
            <svg width="110" height="110" viewBox="0 0 110 110" className="shrink-0">
              <g transform="rotate(-90 55 55)">
                {allocation.map((a) => {
                  const frac = a.value / total;
                  const dash = frac * C;
                  const el = (
                    <circle
                      key={a.label}
                      cx="55"
                      cy="55"
                      r={R}
                      fill="none"
                      stroke={a.color}
                      strokeWidth="14"
                      strokeDasharray={`${dash} ${C - dash}`}
                      strokeDashoffset={-offset}
                    />
                  );
                  offset += dash;
                  return el;
                })}
              </g>
            </svg>
            <ul className="min-w-0 flex-1 space-y-1.5">
              {allocation.map((a) => (
                <li key={a.label} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: a.color }}
                    />
                    <span className="truncate">{a.label}</span>
                  </span>
                  <span className="tabular shrink-0 text-slate-400">
                    {((a.value / total) * 100).toFixed(1)}% · {fmtPrice(a.value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
