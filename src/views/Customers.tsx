import { useMemo, useState } from 'react';
import type { Customer, LiveQuote, Trade, Transaction } from '@/lib/supabase';
import { supabase } from '@/lib/supabase';
import { fmtMoney } from '@/lib/market';
import { Field, inputCls, Modal } from '@/components/Modal';
import CustomerDetail from '@/components/CustomerDetail';
import { Pencil, Plus, Search, Trash2, UserRound } from 'lucide-react';

interface Props {
  customers: Customer[];
  balanceFor: (id: string) => number;
  refresh: () => Promise<void>;
  trades: Trade[];
  transactions: Transaction[];
  quotes: LiveQuote[];
}

type Draft = {
  full_name: string;
  email: string;
  phone: string;
  tier: Customer['tier'];
  status: Customer['status'];
  risk_score: number;
  payout_destination: string;
  opening_deposit: string;
};

const emptyDraft: Draft = {
  full_name: '', email: '', phone: '', tier: 'standard', status: 'active',
  risk_score: 50, payout_destination: '', opening_deposit: '0',
};

export default function Customers({ customers, balanceFor, refresh, trades, transactions, quotes }: Props) {
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Customer | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.tier.includes(q),
    );
  }, [customers, query]);

  const openAdd = () => {
    setEditing(null);
    setDraft(emptyDraft);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setDraft({
      full_name: c.full_name,
      email: c.email,
      phone: c.phone ?? '',
      tier: c.tier,
      status: c.status,
      risk_score: c.risk_score,
      payout_destination: c.payout_destination ?? '',
      opening_deposit: '0',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const save = async () => {
    if (!draft.full_name.trim() || !draft.email.trim()) {
      setFormError('Name and email are required.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        const { error } = await supabase
          .from('customers')
          .update({
            full_name: draft.full_name.trim(),
            email: draft.email.trim(),
            phone: draft.phone.trim() || null,
            tier: draft.tier,
            status: draft.status,
            risk_score: draft.risk_score,
            payout_destination: draft.payout_destination.trim() || null,
          })
          .eq('id', editing.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('customers')
          .insert({
            full_name: draft.full_name.trim(),
            email: draft.email.trim(),
            phone: draft.phone.trim() || null,
            tier: draft.tier,
            status: draft.status,
            risk_score: draft.risk_score,
            payout_destination: draft.payout_destination.trim() || null,
          })
          .select()
          .maybeSingle();
        if (error) throw error;
        if (data) {
          const deposit = Number(draft.opening_deposit) || 0;
          const { error: accErr } = await supabase.from('accounts').insert({
            customer_id: data.id,
            currency: 'USD',
            balance: Math.max(0, deposit),
          });
          if (accErr) throw accErr;
          if (deposit > 0) {
            await supabase.from('transactions').insert({
              customer_id: data.id,
              kind: 'deposit',
              amount: deposit,
              currency: 'USD',
              description: 'Opening deposit',
            });
          }
        }
      }
      await refresh();
      setModalOpen(false);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not save customer.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Customer) => {
    const { error } = await supabase.from('customers').delete().eq('id', c.id);
    if (error) {
      setFormError(error.message);
      return;
    }
    if (selected?.id === c.id) setSelected(null);
    await refresh();
  };

  const moveMoney = async (customerId: string, kind: 'deposit' | 'withdrawal', amount: number) => {
    const { error } = await supabase.rpc('move_customer_cash', {
      p_customer_id: customerId,
      p_kind: kind,
      p_amount: amount,
      p_description: kind === 'deposit' ? 'Cash deposit at desk' : 'Cash withdrawal at desk',
    });
    if (error) throw error;
    await refresh();
  };

  const tierStyle: Record<Customer['tier'], string> = {
    private: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    premium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    standard: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  };

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search customers…"
            className={`${inputCls} pl-9`}
          />
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition hover:bg-cyan-400"
        >
          <Plus size={16} /> New customer
        </button>
      </div>

      {formError && !modalOpen && (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2 text-sm text-rose-300">
          {formError}
        </p>
      )}

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/60">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-slate-400">
              <th className="px-5 py-3 font-medium">Customer</th>
              <th className="hidden px-5 py-3 font-medium md:table-cell">Tier</th>
              <th className="hidden px-5 py-3 font-medium lg:table-cell">Status</th>
              <th className="px-5 py-3 text-right font-medium">Balance</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-slate-500">
                  {customers.length === 0 ? 'No customers yet.' : 'No matches.'}
                </td>
              </tr>
            )}
            {filtered.map((c) => (
              <tr
                key={c.id}
                onClick={() => setSelected(c)}
                className="cursor-pointer border-b border-white/5 transition last:border-0 hover:bg-white/[0.04]"
              >
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500/30 to-teal-600/30 text-cyan-300">
                      <UserRound size={15} />
                    </div>
                    <div>
                      <p className="font-medium">{c.full_name}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </div>
                  </div>
                </td>
                <td className="hidden px-5 py-3.5 md:table-cell">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${tierStyle[c.tier]}`}
                  >
                    {c.tier}
                  </span>
                </td>
                <td className="hidden px-5 py-3.5 lg:table-cell">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs capitalize ${
                      c.status === 'active'
                        ? 'text-emerald-400'
                        : c.status === 'suspended'
                          ? 'text-rose-400'
                          : 'text-slate-400'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        c.status === 'active'
                          ? 'bg-emerald-400'
                          : c.status === 'suspended'
                            ? 'bg-rose-400'
                            : 'bg-slate-400'
                      }`}
                    />
                    {c.status}
                  </span>
                </td>
                <td className="tabular px-5 py-3.5 text-right font-medium">
                  {fmtMoney(balanceFor(c.id))}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(c);
                      }}
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-cyan-500/10 hover:text-cyan-400"
                      title="Edit customer"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(c);
                      }}
                      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                      title="Delete customer"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={modalOpen}
        title={editing ? 'Edit customer' : 'New customer'}
        onClose={() => setModalOpen(false)}
        onSubmit={save}
        submitLabel={saving ? 'Saving…' : editing ? 'Save changes' : 'Create customer'}
        submitDisabled={saving}
      >
        <Field label="Full name">
          <input
            className={inputCls}
            value={draft.full_name}
            onChange={(e) => setDraft({ ...draft, full_name: e.target.value })}
            placeholder="Jordan Rivers"
          />
        </Field>
        <Field label="Email">
          <input
            type="email"
            className={inputCls}
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            placeholder="jordan@sonicmail.com"
          />
        </Field>
        <Field label="Phone">
          <input
            className={inputCls}
            value={draft.phone}
            onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
            placeholder="+1 555 000 0000"
          />
        </Field>
        <Field label="Payout destination">
          <input
            className={inputCls}
            value={draft.payout_destination}
            onChange={(e) => setDraft({ ...draft, payout_destination: e.target.value })}
            placeholder="e.g. Chase ••••4821"
          />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Tier">
            <select
              className={inputCls}
              value={draft.tier}
              onChange={(e) => setDraft({ ...draft, tier: e.target.value as Customer['tier'] })}
            >
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
              <option value="private">Private</option>
            </select>
          </Field>
          <Field label="Status">
            <select
              className={inputCls}
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value as Customer['status'] })}
            >
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
              <option value="dormant">Dormant</option>
            </select>
          </Field>
        </div>
        <Field label={`Risk score — ${draft.risk_score}`}>
          <input
            type="range"
            min={0}
            max={100}
            value={draft.risk_score}
            onChange={(e) => setDraft({ ...draft, risk_score: Number(e.target.value) })}
            className="w-full accent-cyan-500"
          />
        </Field>
        {!editing && (
          <Field label="Opening deposit (USD)">
            <input
              type="number"
              min={0}
              step="0.01"
              className={inputCls}
              value={draft.opening_deposit}
              onChange={(e) => setDraft({ ...draft, opening_deposit: e.target.value })}
            />
          </Field>
        )}
        {formError && modalOpen && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {formError}
          </p>
        )}
      </Modal>

      <CustomerDetail
        customer={selected}
        balance={selected ? balanceFor(selected.id) : null}
        onClose={() => setSelected(null)}
        onMoveMoney={moveMoney}
        trades={trades}
        transactions={transactions}
        quotes={quotes}
      />
    </div>
  );
}
