import type { LiveQuote } from '@/lib/supabase';
import { fmtPrice } from '@/lib/market';
import { TrendingDown, TrendingUp } from 'lucide-react';

export default function Ticker({ quotes }: { quotes: LiveQuote[] }) {
  if (quotes.length === 0) return null;

  const items = [...quotes, ...quotes];

  return (
    <div className="relative overflow-hidden border-b border-white/10 bg-slate-900/80">
      <div className="animate-ticker flex w-max items-center gap-8 py-2">
        {items.map((q, i) => (
          <div key={`${q.id}-${i}`} className="flex items-center gap-2 text-xs whitespace-nowrap">
            <span className="font-semibold text-slate-200">{q.symbol}</span>
            <span className="tabular text-slate-400">{fmtPrice(q.price)}</span>
            <span
              className={`tabular flex items-center gap-1 ${q.changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}
            >
              {q.changePct >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {q.changePct >= 0 ? '+' : ''}
              {q.changePct.toFixed(2)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
