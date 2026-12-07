import { useEffect, useState } from 'react';
import { Plus, Printer, Wallet, FileText, ArrowDownLeft, ArrowUpRight, CheckCircle2, AlertCircle, Edit2, Trash2 } from 'lucide-react';
import api, { openBlob } from '../api';
import { Badge, Button, Card, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination, statusTone } from '../components/UI';
import { errorMessage, dateText, money, qty } from '../lib/format';

const STITCHING_OPERATIONS = [
  { id: 'FS', label: 'FS', full: 'Flatlock / Flat Seam' },
  { id: 'Badlock', label: 'Badlock', full: 'Bandlock / Bartack' },
  { id: 'Overlock', label: 'Overlock', full: 'Overlock (OL)' },
  { id: 'Singer', label: 'Singer', full: 'Single Needle Lockstitch' },
  { id: 'Kaimadi', label: 'Kaimadi', full: 'Hand Fold / Hemming' },
  { id: 'Checking', label: 'Checking', full: 'Inspection & Trimming' }
];

export default function Workers() {
  const [rows, setRows] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [open, setOpen] = useState(false);
  const [editWorker, setEditWorker] = useState(null);
  const [advanceWorker, setAdvanceWorker] = useState(null);
  const [ledgerWorker, setLedgerWorker] = useState(null);
  const [ledgerData, setLedgerData] = useState(null);
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    defaultRatePerDozen: '',
    skills: [],
    operation: '',
    paymentNotes: ''
  });
  const [advanceForm, setAdvanceForm] = useState({
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    method: 'cash',
    reference: '',
    notes: 'Weekly cash advance'
  });

  async function load(page = 1) {
    const res = await api.get('/workers', { params: { page } });
    setRows(res.data);
  }

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
  }, []);

  async function openLedger(worker) {
    setLedgerWorker(worker);
    setLedgerLoading(true);
    try {
      const res = await api.get(`/workers/${worker._id}/ledger`);
      setLedgerData(res.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLedgerLoading(false);
    }
  }

  async function handleAdvanceSubmit(e) {
    e.preventDefault();
    if (!advanceWorker) return;
    try {
      await api.post(`/workers/${advanceWorker._id}/advance`, {
        amount: Number(advanceForm.amount),
        date: advanceForm.date,
        method: advanceForm.method,
        reference: advanceForm.reference,
        notes: advanceForm.notes
      });
      setAdvanceWorker(null);
      setAdvanceForm({
        amount: '',
        date: new Date().toISOString().slice(0, 10),
        method: 'cash',
        reference: '',
        notes: 'Weekly cash advance'
      });
      setSuccessMsg(`Cash advance of ${money(advanceForm.amount)} recorded for ${advanceWorker.name}`);
      setTimeout(() => setSuccessMsg(''), 4000);
      await load(rows.page);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const toggleSkill = (skillId) => {
    setForm((prev) => {
      const current = prev.skills || [];
      const updated = current.includes(skillId)
        ? current.filter((s) => s !== skillId)
        : [...current, skillId];
      return { ...prev, skills: updated, operation: updated.join(', ') };
    });
  };

  async function handleWorkerSave(e) {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        defaultRatePerDozen: Number(form.defaultRatePerDozen || 0),
        skills: form.skills || [],
        operation: (form.skills || []).join(', ')
      };
      if (editWorker) {
        await api.put(`/workers/${editWorker._id}`, payload);
      } else {
        await api.post('/workers', payload);
      }
      setOpen(false);
      setEditWorker(null);
      setForm({ name: '', phone: '', address: '', defaultRatePerDozen: '', skills: [], operation: '', paymentNotes: '' });
      await load(rows.page);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stitching Workers & Wage Ledger"
        subtitle="Manage master tailors and stitching units, issue cash advances, and generate weekly wage settlement vouchers."
        actions={
          <Button
            onClick={() => {
              setEditWorker(null);
              setForm({ name: '', phone: '', address: '', defaultRatePerDozen: '', skills: [], operation: '', paymentNotes: '' });
              setOpen(true);
            }}
          >
            <Plus size={14} />
            <span>Add Stitching Worker / Unit</span>
          </Button>
        }
      />

      <ErrorBanner error={error} onClose={() => setError('')} />

      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Workers Table */}
      <div className="table-wrap">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr>
              <th className="px-4 py-3">Tailor / Unit Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Address / Area</th>
              <th className="px-4 py-3">Default Rate / Dozen</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <Empty title="No workers registered" text="Add tailors or stitching units to issue cut materials and track wage ledgers." />
                </td>
              </tr>
            ) : (
              rows.items.map((w) => (
                <tr key={w._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors border-t border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                    <div>{w.name}</div>
                    <div className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-0.5">{w.workerId}</div>
                    {((w.skills && w.skills.length > 0) || w.operation) && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {(w.skills && w.skills.length > 0 ? w.skills : (w.operation ? w.operation.split(',').map((s) => s.trim()) : [])).map((sk, idx) => (
                          <span
                            key={idx}
                            className="inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800"
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{w.phone || '—'}</td>
                  <td className="px-4 py-3 text-slate-500">{w.address || '—'}</td>
                  <td className="px-4 py-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                    {money(w.defaultRatePerDozen)}
                    <span className="text-[10px] text-slate-400 font-normal"> / dz</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(w.status)}>{w.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setAdvanceWorker(w);
                          setAdvanceForm({
                            amount: '',
                            date: new Date().toISOString().slice(0, 10),
                            method: 'cash',
                            reference: '',
                            notes: 'Weekly cash advance'
                          });
                        }}
                        className="!py-1 !px-2.5 !text-[11px]"
                        title="Issue cash advance"
                      >
                        <Wallet size={12} className="text-amber-500" />
                        <span>Advance</span>
                      </Button>

                      <Button
                        variant="primary"
                        onClick={() => openLedger(w)}
                        className="!py-1 !px-2.5 !text-[11px]"
                        title="View Wage Ledger & Settlement"
                      >
                        <FileText size={12} />
                        <span>Ledger & Payslip</span>
                      </Button>

                      <Button
                        variant="ghost"
                        onClick={() => {
                          const existingSkills = Array.isArray(w.skills) && w.skills.length > 0
                            ? w.skills
                            : (w.operation ? w.operation.split(',').map((s) => s.trim()) : []);
                          setEditWorker(w);
                          setForm({
                            name: w.name,
                            phone: w.phone || '',
                            address: w.address || '',
                            defaultRatePerDozen: w.defaultRatePerDozen || '',
                            skills: existingSkills,
                            operation: existingSkills.join(', '),
                            paymentNotes: w.paymentNotes || ''
                          });
                          setOpen(true);
                        }}
                        className="!p-1.5"
                        title="Edit Worker Details"
                      >
                        <Edit2 size={12} />
                      </Button>

                      <Button
                        variant="danger"
                        onClick={async () => {
                          if (window.confirm(`Delete worker "${w.name}"?`)) {
                            try {
                              await api.delete(`/workers/${w._id}`);
                              await load();
                            } catch (err) {
                              setError(errorMessage(err));
                            }
                          }
                        }}
                        className="!p-1.5"
                        title="Delete Worker"
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={rows.page} total={rows.total} limit={rows.limit} onPage={load} />

      {/* Modal: Add / Edit Worker */}
      <Modal
        open={open}
        title={editWorker ? `Edit Worker (${editWorker.workerId})` : 'Register Stitching Worker / Unit'}
        onClose={() => {
          setOpen(false);
          setEditWorker(null);
        }}
      >
        <form className="space-y-3.5 text-xs" onSubmit={handleWorkerSave}>
          <Field label="Tailor / Stitching Unit Name" required>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Ramesh Kumar / Unit 2"
            />
          </Field>

          {/* Working Operations & Machine Skills */}
          <div className="space-y-1.5 rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/60 dark:bg-slate-900/40">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Working Operations / Machine Skills
              </label>
              <span className="text-[10px] text-teal-600 dark:text-teal-400 font-mono font-bold">
                {form.skills?.length || 0} selected
              </span>
            </div>
            <p className="text-[10px] text-slate-400">
              Click to select operations performed by this worker:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
              {STITCHING_OPERATIONS.map((op) => {
                const isSelected = form.skills?.includes(op.id);
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => toggleSkill(op.id)}
                    className={`flex items-center justify-between p-2 rounded-lg border text-left transition-all ${
                      isSelected
                        ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                        : 'bg-white dark:bg-[#0f172a] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-teal-500'
                    }`}
                  >
                    <div>
                      <span className="font-bold text-xs block">{op.label}</span>
                      <span className={`text-[9px] block ${isSelected ? 'text-teal-100' : 'text-slate-400'}`}>
                        {op.full}
                      </span>
                    </div>
                    <span className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                      {isSelected ? '✓' : '+'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Mobile Phone Number">
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. 9842100000"
              />
            </Field>
            <Field label="Default Stitching Rate (₹ per Dozen)">
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.defaultRatePerDozen}
                onChange={(e) => setForm({ ...form, defaultRatePerDozen: e.target.value })}
                placeholder="e.g. 45"
              />
            </Field>
          </div>
          <Field label="Workshop / Residence Location">
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="e.g. Anupparpalayam, Tiruppur"
            />
          </Field>
          <Field label="Bank / Payment Notes">
            <textarea
              rows={2}
              value={form.paymentNotes}
              onChange={(e) => setForm({ ...form, paymentNotes: e.target.value })}
              placeholder="e.g. Weekly settlement on Saturdays; UPI or cash"
            />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                setOpen(false);
                setEditWorker(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit">{editWorker ? 'Update Worker' : 'Register Worker'}</Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Issue Cash Advance */}
      <Modal
        open={Boolean(advanceWorker)}
        title={`Issue Cash Advance — ${advanceWorker?.name || ''}`}
        onClose={() => setAdvanceWorker(null)}
      >
        {advanceWorker && (
          <form className="space-y-4 text-xs" onSubmit={handleAdvanceSubmit}>
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                Recording Cash Advance for {advanceWorker.name} ({advanceWorker.workerId})
              </p>
              <p className="text-[11px] text-amber-700/80 dark:text-amber-300/80 mt-0.5">
                Advances are tracked in the worker’s wage ledger and will be available for auto-deduction during piece-rate stitching payouts.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Advance Amount (₹)" required>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  autoFocus
                  value={advanceForm.amount}
                  onChange={(e) => setAdvanceForm({ ...advanceForm, amount: e.target.value })}
                  placeholder="e.g. 1000"
                  className="font-mono font-bold text-sm"
                />
              </Field>

              <Field label="Disbursement Date" required>
                <input
                  type="date"
                  required
                  value={advanceForm.date}
                  onChange={(e) => setAdvanceForm({ ...advanceForm, date: e.target.value })}
                />
              </Field>

              <Field label="Payment Method">
                <select
                  value={advanceForm.method}
                  onChange={(e) => setAdvanceForm({ ...advanceForm, method: e.target.value })}
                >
                  <option value="cash">Cash in hand</option>
                  <option value="upi">UPI / GPay / PhonePe</option>
                  <option value="bank_transfer">Bank Transfer / NEFT</option>
                </select>
              </Field>

              <Field label="Reference / Txn ID (Optional)">
                <input
                  value={advanceForm.reference}
                  onChange={(e) => setAdvanceForm({ ...advanceForm, reference: e.target.value })}
                  placeholder="e.g. UPI ref or receipt number"
                />
              </Field>
            </div>

            <Field label="Notes / Reason for Advance">
              <input
                value={advanceForm.notes}
                onChange={(e) => setAdvanceForm({ ...advanceForm, notes: e.target.value })}
                placeholder="e.g. Festival advance, emergency cash"
              />
            </Field>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button variant="secondary" type="button" onClick={() => setAdvanceWorker(null)}>
                Cancel
              </Button>
              <Button type="submit">Confirm & Disburse Advance</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Full Wage Ledger & Settlement Voucher */}
      <Modal
        open={Boolean(ledgerWorker)}
        title={`Worker Wage Ledger & Settlement: ${ledgerWorker?.name || ''}`}
        onClose={() => {
          setLedgerWorker(null);
          setLedgerData(null);
        }}
      >
        {ledgerLoading ? (
          <div className="py-12 text-center text-slate-400">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
            <p className="mt-2 text-xs">Computing worker wage ledger…</p>
          </div>
        ) : ledgerData ? (
          <div className="space-y-5 text-xs">
            {/* Header Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">
                  {ledgerData.worker?.name} <span className="font-mono text-teal-600">({ledgerData.worker?.workerId})</span>
                </p>
                <p className="text-[11px] text-slate-500">
                  Phone: {ledgerData.worker?.phone || '—'} · Address: {ledgerData.worker?.address || '—'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="primary"
                  onClick={() => openBlob(`/workers/${ledgerData.worker?._id}/payslip`)}
                >
                  <Printer size={13} />
                  <span>Print Payslip / Settlement Voucher (PDF)</span>
                </Button>
              </div>
            </div>

            {/* Financial Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2.5 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">1. Gross Earned</span>
                <span className="font-display text-sm font-black text-slate-900 dark:text-white">
                  {money(ledgerData.summary.totalEarned)}
                </span>
                <span className="block text-[10px] text-slate-400">Stitching charges</span>
              </div>

              <div className="rounded-lg bg-amber-500/10 p-2.5 border border-amber-500/20">
                <span className="text-[10px] text-amber-600 dark:text-amber-400 uppercase font-bold block">2. Advances Issued</span>
                <span className="font-display text-sm font-black text-amber-700 dark:text-amber-300">
                  {money(ledgerData.summary.totalAdvances)}
                </span>
                <span className="block text-[10px] text-amber-600/70">Total cash loans</span>
              </div>

              <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 p-2.5 border border-slate-200 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">3. Advances Deducted</span>
                <span className="font-display text-sm font-black text-slate-700 dark:text-slate-300">
                  {money(ledgerData.summary.totalDeductedAdvances)}
                </span>
                <span className="block text-[10px] text-slate-400">Recovered in payouts</span>
              </div>

              <div className="rounded-lg bg-rose-500/10 p-2.5 border border-rose-500/25">
                <span className="text-[10px] text-rose-600 dark:text-rose-400 uppercase font-bold block">4. Pending Advance</span>
                <span className="font-display text-sm font-black text-rose-700 dark:text-rose-300 font-mono">
                  {money(ledgerData.summary.pendingAdvanceBalance)}
                </span>
                <span className="block text-[10px] text-rose-600/70">Balance to recover</span>
              </div>

              <div className="rounded-lg bg-teal-500/10 p-2.5 border border-teal-500/30">
                <span className="text-[10px] text-teal-700 dark:text-teal-300 uppercase font-bold block">5. Net Wages Payable</span>
                <span className="font-display text-sm font-black text-teal-800 dark:text-teal-300 font-mono">
                  {money(ledgerData.summary.netPayable)}
                </span>
                <span className="block text-[10px] text-teal-600/70">Due to worker</span>
              </div>
            </div>

            {/* Chronological Ledger Table */}
            <div>
              <p className="font-semibold text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
                <span>Transaction History & Running Ledger</span>
                <span className="text-[11px] text-slate-400 font-normal">({ledgerData.ledger.length} events)</span>
              </p>

              <div className="max-h-80 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900 sticky top-0 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="px-3 py-2">Date</th>
                      <th className="px-3 py-2">Event</th>
                      <th className="px-3 py-2">Details / Voucher</th>
                      <th className="px-3 py-2 text-right">Debit (Paid out)</th>
                      <th className="px-3 py-2 text-right">Credit (Earned)</th>
                      <th className="px-3 py-2 text-right">Running Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {ledgerData.ledger.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-slate-400">
                          No transactions found for this worker yet.
                        </td>
                      </tr>
                    ) : (
                      ledgerData.ledger.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                          <td className="px-3 py-2 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                            {dateText(item.date)}
                          </td>
                          <td className="px-3 py-2 font-semibold">
                            {item.type === 'advance' ? (
                              <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                <ArrowDownLeft size={12} /> Cash Advance
                              </span>
                            ) : item.type === 'payout' ? (
                              <span className="text-blue-600 dark:text-blue-400 flex items-center gap-1">
                                <ArrowDownLeft size={12} /> Stitching Payout
                              </span>
                            ) : (
                              <span className="text-teal-600 dark:text-teal-400 flex items-center gap-1">
                                <ArrowUpRight size={12} /> Stitching Work
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                            <p className="font-medium">{item.title}</p>
                            <p className="text-[10px] text-slate-400">{item.subtitle}</p>
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-slate-800 dark:text-slate-200">
                            {item.debit > 0 ? money(item.debit) : '—'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-teal-600 dark:text-teal-400">
                            {item.credit > 0 ? money(item.credit) : '—'}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-slate-900 dark:text-white">
                            {money(item.balance)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  setLedgerWorker(null);
                  setLedgerData(null);
                }}
              >
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
