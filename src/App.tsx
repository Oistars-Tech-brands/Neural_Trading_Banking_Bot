import { useState } from 'react';
import { useBankData } from '@/hooks/useBankData';
import { useMarket } from '@/lib/market';
import Ticker from '@/components/Ticker';
import Dashboard from '@/views/Dashboard';
import Customers from '@/views/Customers';
import Trading from '@/views/Trading';
import { Activity, Loader2, Radio, Users, Zap } from 'lucide-react';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: Activity },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'trading', label: 'Trading', icon: Zap },
] as const;

type TabId = (typeof TABS)[number]['id'];

export default function App() {
  const { customers, accounts, assets, trades, transactions, loading, error, refresh, balanceFor } = useBankData();
  const quotes = useMarket(assets);
  const [tab, setTab] = useState<TabId>('dashboard');

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-teal-600 shadow-lg shadow-cyan-500/25">
              <Radio size={18} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight">
                Super<span className="text-cyan-400">Sonic</span>
              </h1>
              <p className="text-[11px] leading-tight text-slate-400">Trading & Banking Desk</p>
            </div>
          </div>

          <nav className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition sm:px-4 ${
                  tab === id
                    ? 'bg-cyan-500/15 text-cyan-300 shadow-inner'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon size={14} />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </nav>
        </div>
        <Ticker quotes={quotes} />
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loading ? (
          <div className="flex h-64 items-center justify-center gap-3 text-slate-400">
            <Loader2 size={20} className="animate-spin" />
            <span className="text-sm">Connecting to the desk…</span>
          </div>
        ) : error ? (
          <div className="mx-auto max-w-md rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center">
            <p className="font-medium text-rose-300">Could not reach the desk</p>
            <p className="mt-1 text-sm text-rose-300/80">{error}</p>
            <button
              onClick={() => refresh()}
              className="mt-4 rounded-lg bg-rose-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-400"
            >
              Retry
            </button>
          </div>
        ) : tab === 'dashboard' ? (
          <Dashboard
            quotes={quotes}
            customers={customers}
            trades={trades}
            balanceFor={balanceFor}
            onNavigate={(t) => setTab(t as TabId)}
          />
        ) : tab === 'customers' ? (
          <Customers
            customers={customers}
            balanceFor={balanceFor}
            refresh={refresh}
            trades={trades}
            transactions={transactions}
            quotes={quotes}
          />
        ) : (
          <Trading
            quotes={quotes}
            customers={customers}
            balanceFor={balanceFor}
            trades={trades}
            refresh={refresh}
          />
        )}
      </main>
    </div>
  );
}
