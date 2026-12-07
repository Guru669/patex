import { useEffect, useState } from 'react';
import { Printer, CheckCircle2, Wallet, ArrowRight, DollarSign } from 'lucide-react';
import api, { openBlob } from '../api';
import { Badge, Button, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination, statusTone } from '../components/UI';
import { errorMessage, money, qty } from '../lib/format';

export default function StitchingPayments() {
  const [rows, setRows] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [pay, setPay] = useState(null);
  const [amount, setAmount] = useState('');
  const [workerAdvance, setWorkerAdvance] = useState(0);
  const [deductAdvance, setDeductAdvance] = useState(false);
  const [advanceDeductionAmount, setAdvanceDeductionAmount] = useState('0');
  const [method, setMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function load(page = 1) {
    const res = await api.get('/charges', { params: { page } });
    setRows(res.data);
  }

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
  }, []);

  async function handleOpenPay(charge) {
    setPay(charge);
    setAmount(String(charge.outstandingAmount));
    setMethod('cash');
    setNotes('');
    setWorkerAdvance(0);
    setDeductAdvance(false);
    setAdvanceDeductionAmount('0');

    try {
      const workerId = charge.worker?._id || charge.worker;
      if (workerId) {
        const advRes = await api.get(`/workers/${workerId}/advance-balance`);
        const bal = advRes.data.advanceBalance || 0;
        setWorkerAdvance(bal);
        if (bal > 0) {
          setDeductAdvance(true);
          const autoDed = Math.min(charge.outstandingAmount, bal);
          setAdvanceDeductionAmount(String(autoDed));
        }
      }
    } catch (err) {
      console.error('Error fetching worker advance balance:', err);
    }
  }

  const grossAmount = Number(amount) || 0;
  const dedAmount = deductAdvance ? Math.min(grossAmount, Number(advanceDeductionAmount) || 0) : 0;
  const netPayable = Math.max(0, grossAmount - dedAmount);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stitching Charges & Wage Payouts"
        subtitle="Settle piece-rate stitching wages per dozen, with automated advance deduction and printable payment vouchers."
      />

      <ErrorBanner error={error} onClose={() => setError('')} />

      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="table-wrap">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr>
              <th className="px-4 py-3">Charge Ref</th>
              <th className="px-4 py-3">Worker / Tailor</th>
              <th className="px-4 py-3">Pieces Done</th>
              <th className="px-4 py-3">Eligible Dozens</th>
              <th className="px-4 py-3">Rate / Dz</th>
              <th className="px-4 py-3">Total Amount</th>
              <th className="px-4 py-3">Outstanding</th>
              <th className="px-4 py-3">Rule</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.items.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center">
                  <Empty title="No charges recorded yet" text="Stitching charges appear automatically when completed pieces are returned from workers." />
                </td>
              </tr>
            ) : (
              rows.items.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors border-t border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3 font-mono font-bold text-teal-600 dark:text-teal-400">{c.chargeNumber}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{c.worker?.name || '—'}</td>
                  <td className="px-4 py-3 font-mono">{qty(c.completedPieces)} pcs</td>
                  <td className="px-4 py-3 font-mono font-bold">{qty(c.eligibleDozens)} dz</td>
                  <td className="px-4 py-3 font-mono">{money(c.ratePerDozen)}</td>
                  <td className="px-4 py-3 font-mono font-bold">{money(c.chargeAmount)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(c.status)}>
                      {money(c.outstandingAmount)} ({c.status})
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">{c.incompleteDozenRule}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      {c.outstandingAmount > 0 && (
                        <Button
                          variant="primary"
                          onClick={() => handleOpenPay(c)}
                          className="!py-1 !px-2.5 !text-[11px]"
                        >
                          <Wallet size={12} />
                          <span>Pay Wages</span>
                        </Button>
                      )}

                      <Button
                        variant="secondary"
                        onClick={() => openBlob(`/charges/${c._id}/payslip`)}
                        className="!py-1 !px-2.5 !text-[11px]"
                        title="Print Piece-rate Wage Voucher"
                      >
                        <Printer size={11} />
                        <span>Voucher</span>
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

      {/* Modal: Payout with Automated Advance Deduction */}
      <Modal open={Boolean(pay)} title={`Disburse Stitching Payment — ${pay?.chargeNumber || ''}`} onClose={() => setPay(null)}>
        {pay && (
          <form
            className="space-y-4 text-xs"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.post('/payments', {
                  type: 'stitching',
                  charge: pay._id,
                  worker: pay.worker?._id || pay.worker,
                  company: pay.company?._id || pay.company,
                  order: pay.order?._id || pay.order,
                  amount: grossAmount,
                  advanceDeduction: dedAmount,
                  netPaid: netPayable,
                  method,
                  notes
                });
                setSuccessMsg(`Payment recorded for ${pay.chargeNumber}. Net cash paid: ${money(netPayable)}`);
                setTimeout(() => setSuccessMsg(''), 4000);
                setPay(null);
                setAmount('');
                await load(rows.page);
              } catch (err) {
                setError(errorMessage(err));
              }
            }}
          >
            {/* Charge Details Card */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Worker / Unit:</span>
                <span className="font-bold text-slate-900 dark:text-white">{pay.worker?.name}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500">Completed Output:</span>
                <span className="font-mono font-semibold">
                  {pay.completedPieces} pcs ({pay.eligibleDozens} dz @ {money(pay.ratePerDozen)}/dz)
                </span>
              </div>
              <div className="flex justify-between items-center text-xs pt-1 border-t border-slate-200 dark:border-slate-800">
                <span className="text-slate-500">Outstanding on this Charge:</span>
                <span className="font-mono font-bold text-teal-600 dark:text-teal-400">{money(pay.outstandingAmount)}</span>
              </div>
            </div>

            {/* Advance Deduction Section */}
            {workerAdvance > 0 ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Wallet size={14} className="text-amber-600 dark:text-amber-400" />
                    <span className="font-bold text-amber-900 dark:text-amber-200">
                      Pending Cash Advance: {money(workerAdvance)}
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer text-amber-900 dark:text-amber-200">
                    <input
                      type="checkbox"
                      checked={deductAdvance}
                      onChange={(e) => {
                        setDeductAdvance(e.target.checked);
                        if (e.target.checked) {
                          setAdvanceDeductionAmount(String(Math.min(grossAmount, workerAdvance)));
                        } else {
                          setAdvanceDeductionAmount('0');
                        }
                      }}
                      className="rounded text-teal-600 focus:ring-teal-500"
                    />
                    <span>Auto-deduct from advance</span>
                  </label>
                </div>

                {deductAdvance && (
                  <div className="pt-2 border-t border-amber-500/20">
                    <Field label={`Deduction from Advance (Max: ${money(Math.min(grossAmount, workerAdvance))})`}>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max={Math.min(grossAmount, workerAdvance)}
                        value={advanceDeductionAmount}
                        onChange={(e) => setAdvanceDeductionAmount(e.target.value)}
                        className="font-mono font-bold text-xs"
                      />
                    </Field>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400 italic">No outstanding advances found for this worker.</p>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Gross Amount to Settle (₹)" required>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={pay.outstandingAmount}
                  required
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (deductAdvance && workerAdvance > 0) {
                      setAdvanceDeductionAmount(String(Math.min(Number(e.target.value) || 0, workerAdvance)));
                    }
                  }}
                  className="font-mono font-bold text-xs"
                />
              </Field>

              <Field label="Payment Disbursement Method">
                <select value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option value="cash">Cash in hand</option>
                  <option value="upi">UPI / GPay / PhonePe</option>
                  <option value="bank_transfer">Bank Transfer / NEFT</option>
                </select>
              </Field>
            </div>

            {/* Net Payout Summary Card */}
            <div className="rounded-lg bg-teal-500/10 border border-teal-500/20 p-3 space-y-1">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-400">Gross Charge Settlement:</span>
                <span className="font-mono">{money(grossAmount)}</span>
              </div>
              {deductAdvance && dedAmount > 0 && (
                <div className="flex justify-between items-center text-xs text-rose-600 dark:text-rose-400">
                  <span>Less: Advance Recovered:</span>
                  <span className="font-mono font-bold">- {money(dedAmount)}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-xs pt-1.5 border-t border-teal-500/20 font-bold">
                <span className="text-teal-900 dark:text-teal-200">Net Cash Payable to Worker:</span>
                <span className="font-mono text-base text-teal-700 dark:text-teal-300">{money(netPayable)}</span>
              </div>
            </div>

            <Field label="Disbursement Notes (Optional)">
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Paid weekly lot completion"
              />
            </Field>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button variant="secondary" type="button" onClick={() => setPay(null)}>
                Cancel
              </Button>
              <Button type="submit">Confirm Payout & Update Ledger</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
