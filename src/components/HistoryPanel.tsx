import type { LiveQuote, Trade, Transaction } from '@/lib/supabase';
import { fmtMoney, fmtPrice } from '@/lib/market';

interface Props {
  customerId: string;
  trades: Trade[];
  transactions: Transaction[];
  quotes: LiveQuote[];
}

export default function HistoryPanel({ customerId, trades, transactions, quotes }: Props) {
  const symbolOf = (assetId: string) => quotes.find((q) => q.id === assetId)?.symbol ?? '—';

  const myTrades = trades
    .filter((t) => t.customer_id === customerId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const myTransfers = transactions
    .filter((t) => t.customer_id === customerId && (t.kind === 'deposit' || t.kind === 'withdrawal'))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const fmtTime = (iso: string) =>
    new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="space-y-5">
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
          Trade orders ({myTrades.length})
        </p>
        {myTrades.length === 0 ? (
          <p className="text-sm text-slate-500">No trades yet for this customer.</p>
        ) : (
          <ul className="space-y-2">
            {myTrades.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      t.side === 'buy'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-rose-500/15 text-rose-400'
                    }`}
                  >
                    {t.side}
                  </span>
                  <span className="truncate">
                    {t.quantity} {symbolOf(t.asset_id)}
                    <span className="text-slate-500"> @ {fmtPrice(Number(t.price))}</span>
                  </span>
                </div>
                <div className="shrink-0 text-right">
                  <p className="tabular">{fmtMoney(Number(t.quantity) * Number(t.price))}</p>
                  <p className="text-[11px] text-slate-500">{fmtTime(t.created_at)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
          Cash transfers ({myTransfers.length})
        </p>
        {myTransfers.length === 0 ? (
          <p className="text-sm text-slate-500">No deposits or withdrawals yet.</p>
        ) : (
          <ul className="space-y-2">
            {myTransfers.map((t) => {
              const amt = Number(t.amount);
              const isDeposit = t.kind === 'deposit';
              return (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        isDeposit ? 'bg-cyan-500/15 text-cyan-400' : 'bg-amber-500/15 text-amber-400'
                      }`}
                    >
                      {t.kind}
                    </span>
                    <span className="truncate text-slate-400">{t.description ?? t.kind}</span>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className={`tabular ${isDeposit ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {isDeposit ? '+' : ''}
                      {fmtMoney(amt)}
                    </p>
                    <p className="text-[11px] text-slate-500">{fmtTime(t.created_at)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
