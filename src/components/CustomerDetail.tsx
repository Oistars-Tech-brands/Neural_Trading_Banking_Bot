import type { Customer, LiveQuote, Trade, Transaction } from '@/lib/supabase';
import { fmtMoney } from '@/lib/market';
import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, X } from 'lucide-react';
import PortfolioPanel from '@/components/PortfolioPanel';
import HistoryPanel from '@/components/HistoryPanel';

interface Props {
  customer: Customer | null;
  balance: number | null;
  onClose: () => void;
  onMoveMoney: (customerId: string, kind: 'deposit' | 'withdrawal', amount: number) => Promise<void>;
  trades: Trade[];
  transactions: Transaction[];
  quotes: LiveQuote[];
}

export default function CustomerDetail({
  customer,
  balance,
  onClose,
  onMoveMoney,
  trades,
  transactions,
  quotes,
}: Props) {
  const [visible, setVisible] = useState(false);
  const [cashAmount, setCashAmount] = useState('');
  const [processing, setProcessing] = useState<'deposit' | 'withdrawal' | null>(null);
  const [cashError, setCashError] = useState<string | null>(null);
  const [cashOk, setCashOk] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<'performance' | 'history'>('performance');

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  if (!customer) return null;

  const handleCash = async (kind: 'deposit' | 'withdrawal') => {
    if (!customer || balance == null || balance < 0) return;
    const amount = Number(cashAmount);
    if (!amount || amount <= 0) return;
    if (kind === 'withdrawal' && amount > balance) {
      setCashError('Amount exceeds available balance.');
      return;
    }
    if (kind === 'withdrawal' && !customer.payout_destination) {
      setCashError('Set a payout destination before processing withdrawals.');
      return;
    }
    setProcessing(kind);
    setCashError(null);
    setCashOk(null);
    try {
      await onMoveMoney(customer.id, kind, amount);
      setCashOk(
        kind === 'deposit'
          ? `Deposited ${fmtMoney(amount)}`
          : `Withdrew ${fmtMoney(amount)} to ${customer.payout_destination}`,
      );
      setCashAmount('');
    } catch (e) {
      setCashError(e instanceof Error ? e.message : 'Could not process the request.');
    } finally {
      setProcessing(null);
    }
  };

  const tiers: Customer['tier'][] = ['standard', 'premium', 'private'];
  const statusColor =
    customer.status === 'active'
      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
      : customer.status === 'suspended'
        ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
        : 'bg-slate-500/15 text-slate-400 border-slate-500/30';

  return (
    <div
      className={`fixed inset-0 z-40 transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <aside
        className={`absolute right-0 top-0 h-full w-full max-w-md border-l border-white/10 bg-slate-900 shadow-2xl transition-transform duration-300 ${visible ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex items-start justify-between border-b border-white/10 p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-teal-600 text-lg font-bold text-white">
              {customer.full_name
                .split(' ')
                .map((w) => w[0])
                .join('')}
            </div>
            <div>
              <h2 className="text-lg font-semibold">{customer.full_name}</h2>
              <p className="text-sm text-slate-400">{customer.email}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="rounded-xl border border-white/10 bg-gradient-to-br from-cyan-500/10 to-transparent p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Cash balance
            </p>
            <p className="tabular mt-1 text-3xl font-semibold">
              {balance !== null ? fmtMoney(balance) : '—'}
            </p>
            {balance !== null && (
              <div className="mt-4 space-y-2">
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={cashAmount}
                  onChange={(e) => {
                    setCashAmount(e.target.value);
                    setCashError(null);
                    setCashOk(null);
                  }}
                  placeholder="0.00"
                  className="tabular w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none transition placeholder-slate-500 focus:border-cyan-500/60 focus:ring-2 focus:ring-cyan-500/20"
                />
                <div className="flex gap-2">
                  <button
                    disabled={!cashAmount || Number(cashAmount) <= 0 || processing !== null}
                    onClick={() => handleCash('deposit')}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600/90 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowDownToLine size={14} />
                    {processing === 'deposit' ? 'Depositing…' : 'Deposit'}
                  </button>
                  <button
                    disabled={
                      !cashAmount ||
                      Number(cashAmount) <= 0 ||
                      Number(cashAmount) > balance ||
                      processing !== null
                    }
                    onClick={() => handleCash('withdrawal')}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-rose-600/90 py-2 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowUpFromLine size={14} />
                    {processing === 'withdrawal' ? 'Withdrawing…' : 'Withdraw'}
                  </button>
                </div>
                {cashError && <p className="text-xs text-rose-400">{cashError}</p>}
                {cashOk && <p className="text-xs text-emerald-400">{cashOk}</p>}
              </div>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-slate-400">Phone</dt>
              <dd className="mt-0.5">{customer.phone ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Payout destination</dt>
              <dd className="mt-0.5">{customer.payout_destination ?? 'Not set'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">Joined</dt>
              <dd className="mt-0.5">
                {new Date(customer.created_at).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </dd>
            </div>
            <div>
              <dt className="text-slate-400">Status</dt>
              <dd className="mt-0.5">
                <span
                  className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${statusColor}`}
                >
                  {customer.status}
                </span>
              </dd>
            </div>
          </dl>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-300">Tier</p>
            <div className="flex gap-2">
              {tiers.map((t) => (
                <span
                  key={t}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                    customer.tier === t
                      ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/40'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-300">Risk score</span>
              <span className="tabular text-slate-400">{customer.risk_score}/100</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  customer.risk_score > 70
                    ? 'bg-rose-500'
                    : customer.risk_score > 40
                      ? 'bg-amber-500'
                      : 'bg-emerald-500'
                }`}
                style={{ width: `${customer.risk_score}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-4 flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
              {(
                [
                  ['performance', 'Performance'],
                  ['history', 'Trade history'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setDrawerTab(id)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition ${
                    drawerTab === id
                      ? 'bg-cyan-500/15 text-cyan-300'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {drawerTab === 'performance' ? (
              <PortfolioPanel
                customerId={customer.id}
                trades={trades}
                transactions={transactions}
                quotes={quotes}
                balance={balance ?? 0}
              />
            ) : (
              <HistoryPanel
                customerId={customer.id}
                trades={trades}
                transactions={transactions}
                quotes={quotes}
              />
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
