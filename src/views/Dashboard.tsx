import type { Customer, LiveQuote, Trade } from '@/lib/supabase';
import { fmtMoney, fmtPrice } from '@/lib/market';
import {
  Activity, ArrowDownRight, ArrowUpRight, BadgeDollarSign, TrendingUp, Users, Zap,
} from 'lucide-react';

interface Props {
  quotes: LiveQuote[];
  customers: Customer[];
  trades: Trade[];
  balanceFor: (id: string) => number;
  onNavigate: (tab: string) => void;
}

function Sparkline({ points, up }: { points: number[]; up: boolean }) {
  if (points.length < 2) return null;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const d = points
    .map((p, i) => `${(i / (points.length - 1)) * 100},${28 - ((p - min) / range) * 24}`)
    .join(' L ');
  return (
    <svg width="100%" height="32" viewBox="0 0 100 32" preserveAspectRatio="none" className="opacity-80">
      <path d={`M ${d}`} fill="none" stroke={up ? '#34d399' : '#fb7185'} strokeWidth="1.5" />
    </svg>
  );
}

export default function Dashboard({ quotes, customers, trades, balanceFor, onNavigate }: Props) {
  const totalAUM = customers.reduce((s, c) => s + balanceFor(c.id), 0);
  const active = customers.filter((c) => c.status === 'active').length;
  const todayTrades = trades.filter(
    (t) => Date.now() - new Date(t.created_at).getTime() < 24 * 3600 * 1000,
  );
  const volume24h = todayTrades.reduce((s, t) => s + t.quantity * t.price, 0);

  const gainers = [...quotes].sort((a, b) => b.changePct - a.changePct).slice(0, 4);

  const stats = [
    {
      label: 'Assets under management',
      value: fmtMoney(totalAUM),
      icon: BadgeDollarSign,
      accent: 'from-cyan-500/20 to-cyan-500/5 text-cyan-400',
    },
    {
      label: 'Active customers',
      value: `${active} / ${customers.length}`,
      icon: Users,
      accent: 'from-teal-500/20 to-teal-500/5 text-teal-400',
    },
    {
      label: '24h trade volume',
      value: fmtMoney(volume24h),
      icon: Activity,
      accent: 'from-emerald-500/20 to-emerald-500/5 text-emerald-400',
    },
    {
      label: 'Trades executed',
      value: String(trades.length),
      icon: Zap,
      accent: 'from-amber-500/20 to-amber-500/5 text-amber-400',
    },
  ];

  return (
    <div className="animate-fade-up space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 transition hover:border-white/20"
          >
            <div className={`mb-3 inline-flex rounded-lg bg-gradient-to-br p-2 ${s.accent}`}>
              <s.icon size={18} />
            </div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{s.label}</p>
            <p className="tabular mt-1 text-2xl font-semibold">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Live market</h2>
            <button
              onClick={() => onNavigate('trading')}
              className="text-xs font-medium text-cyan-400 transition hover:text-cyan-300"
            >
              Open trading terminal →
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {quotes.slice(0, 8).map((q) => (
              <div
                key={q.id}
                className="rounded-xl border border-white/5 bg-white/[0.03] p-3 transition hover:border-cyan-500/30"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{q.symbol}</span>
                  <span
                    className={`tabular flex items-center text-xs ${q.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
                  >
                    {q.changePct >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                    {Math.abs(q.changePct).toFixed(2)}%
                  </span>
                </div>
                <p className="tabular mt-1 text-sm text-slate-300">{fmtPrice(q.price)}</p>
                <Sparkline points={q.sparkline} up={q.changePct >= 0} />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
            <div className="mb-4 flex items-center gap-2">
              <TrendingUp size={16} className="text-emerald-400" />
              <h2 className="font-semibold">Top movers</h2>
            </div>
            <ul className="space-y-3">
              {gainers.map((q) => (
                <li key={q.id} className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-medium">{q.symbol}</p>
                    <p className="text-xs text-slate-500">{q.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="tabular">{fmtPrice(q.price)}</p>
                    <p className={`tabular text-xs ${q.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {q.changePct >= 0 ? '+' : ''}
                      {q.changePct.toFixed(2)}%
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-6">
            <h2 className="mb-4 font-semibold">Recent activity</h2>
            {trades.length === 0 ? (
              <p className="text-sm text-slate-500">No trades yet. Execute one from the terminal.</p>
            ) : (
              <ul className="space-y-3">
                {trades.slice(0, 5).map((t) => {
                  const c = customers.find((c) => c.id === t.customer_id);
                  const a = quotes.find((q) => q.id === t.asset_id);
                  return (
                    <li key={t.id} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            t.side === 'buy' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                          }`}
                        >
                          {t.side}
                        </span>
                        <span>
                          {c?.full_name ?? 'Unknown'} · {a?.symbol ?? '—'}
                        </span>
                      </div>
                      <span className="tabular text-slate-400">
                        {fmtMoney(t.quantity * t.price)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
