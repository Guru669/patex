import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Plus,
  Printer,
  Scissors,
  Trash2,
  Wallet
} from 'lucide-react';
import api, { openBlob } from '../api';
import { dateText, errorMessage, money } from '../lib/format';
import {
  calculateStitchingPayment,
  dozensToPieces,
  formatDozenParts,
  piecesToDozens,
  round2,
  type IncompleteDozenRule
} from '../lib/calculations';
import type { OrderRef, SettingsData, StitchingBatchItem, StitchingChargeItem, WorkerItem } from '../types/erp';
import { SplitText } from '../components/reactbits';
import {
  ConfirmDialog,
  DataTable,
  FormDialog,
  StatCard,
  StatusBadge,
  useToast,
  type DataColumn
} from '../components/erp';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';

export default function Stitching() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [batches, setBatches] = useState<StitchingBatchItem[]>([]);
  const [charges, setCharges] = useState<StitchingChargeItem[]>([]);
  const [workers, setWorkers] = useState<WorkerItem[]>([]);
  const [orders, setOrders] = useState<OrderRef[]>([]);
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [entryOpen, setEntryOpen] = useState(false);
  const [returnBatch, setReturnBatch] = useState<StitchingBatchItem | null>(null);
  const [payCharge, setPayCharge] = useState<StitchingChargeItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<StitchingBatchItem | null>(null);

  const [unitMode, setUnitMode] = useState<'pieces' | 'dozens'>('dozens');
  const [form, setForm] = useState({
    worker: '',
    order: '',
    issueDate: new Date().toISOString().slice(0, 10),
    issuedInput: '10',
    completedNowInput: '0',
    ratePerDozen: '0',
    incompleteDozenRule: 'proportional' as IncompleteDozenRule,
    notes: ''
  });

  const [retForm, setRetForm] = useState({
    completedMode: 'pieces' as 'pieces' | 'dozens',
    completedInput: '0',
    rejectedPieces: '0'
  });

  const [payForm, setPayForm] = useState({
    amount: '',
    deductAdvance: '0',
    method: 'cash',
    date: new Date().toISOString().slice(0, 10),
    notes: ''
  });
  const [workerAdvanceBalance, setWorkerAdvanceBalance] = useState(0);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [bRes, cRes, wRes, oRes, sRes] = await Promise.all([
        api.get('/stitching', { params: { limit: 150 } }),
        api.get('/charges', { params: { limit: 150 } }),
        api.get('/workers', { params: { status: 'active', workType: 'stitching', limit: 100 } }),
        api.get('/orders', { params: { limit: 100 } }),
        api.get('/settings')
      ]);
      const batchList: StitchingBatchItem[] = bRes.data.items || [];
      const chargeList: StitchingChargeItem[] = cRes.data.items || [];
      const workerList: WorkerItem[] = wRes.data.items || [];
      const orderList: OrderRef[] = (oRes.data.items || []).filter(
        (o: OrderRef) => !['Draft', 'Cancelled'].includes(o.status)
      );
      const sett: SettingsData = sRes.data;

      setBatches(batchList);
      setCharges(chargeList);
      setWorkers(workerList);
      setOrders(orderList);
      setSettings(sett);

      setForm((prev) => ({
        ...prev,
        worker: prev.worker || workerList[0]?._id || '',
        order: prev.order || orderList[0]?._id || '',
        ratePerDozen:
          prev.ratePerDozen !== '0'
            ? prev.ratePerDozen
            : String(workerList[0]?.defaultRatePerDozen || sett?.defaultRatePerDozen || 0),
        incompleteDozenRule: sett?.incompleteDozenRule || 'proportional'
      }));
    } catch (err) {
      toast.error('Failed to load stitching data', errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setEntryOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const chargeByBatchId = useMemo(() => {
    const map: Record<string, StitchingChargeItem> = {};
    charges.forEach((c) => {
      if (c.batch?._id) map[c.batch._id] = c;
    });
    return map;
  }, [charges]);

  const handleWorkerChange = (workerId: string) => {
    const w = workers.find((item) => item._id === workerId);
    setForm((prev) => ({
      ...prev,
      worker: workerId,
      ratePerDozen: String(w?.defaultRatePerDozen || settings?.defaultRatePerDozen || 0)
    }));
  };

  const entryIssuedPieces = useMemo(() => {
    const n = Number(form.issuedInput || 0);
    return unitMode === 'dozens' ? dozensToPieces(n) : Math.round(n);
  }, [form.issuedInput, unitMode]);

  const entryCompletedPieces = useMemo(() => {
    const n = Number(form.completedNowInput || 0);
    return unitMode === 'dozens' ? dozensToPieces(n) : Math.round(n);
  }, [form.completedNowInput, unitMode]);

  const entryPaymentPreview = useMemo(
    () =>
      calculateStitchingPayment({
        completedPieces: entryCompletedPieces,
        ratePerDozen: Number(form.ratePerDozen || 0),
        rule: form.incompleteDozenRule
      }),
    [entryCompletedPieces, form.ratePerDozen, form.incompleteDozenRule]
  );

  const returnCompletedPieces = useMemo(() => {
    const n = Number(retForm.completedInput || 0);
    return retForm.completedMode === 'dozens' ? dozensToPieces(n) : Math.round(n);
  }, [retForm.completedInput, retForm.completedMode]);

  const returnPaymentPreview = useMemo(() => {
    if (!returnBatch) return null;
    return calculateStitchingPayment({
      completedPieces: returnCompletedPieces,
      ratePerDozen: returnBatch.ratePerDozen,
      rule: returnBatch.incompleteDozenRule
    });
  }, [returnBatch, returnCompletedPieces]);

  const stats = useMemo(() => {
    const completedPieces = batches.reduce((s, b) => s + Number(b.completedPieces || 0), 0);
    const pendingPieces = batches.reduce((s, b) => s + Number(b.pendingPieces || 0), 0);
    const totalPayable = charges.reduce((s, c) => s + Number(c.chargeAmount || 0), 0);
    const outstanding = charges.reduce((s, c) => s + Number(c.outstandingAmount || 0), 0);
    return {
      completedPieces,
      completedDozens: round2(piecesToDozens(completedPieces)),
      pendingPieces,
      totalPayable,
      outstanding
    };
  }, [batches, charges]);

  const handleCreateEntry = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.worker || !form.order) {
      toast.error('Missing fields', 'Please select both Worker and Order.');
      return;
    }
    if (entryIssuedPieces <= 0) {
      toast.error('Invalid quantity', 'Issued pieces must be greater than zero.');
      return;
    }
    if (entryCompletedPieces > entryIssuedPieces) {
      toast.error('Invalid completion', 'Completed quantity cannot exceed issued quantity.');
      return;
    }
    setBusy(true);
    try {
      const created = await api.post('/stitching', {
        worker: form.worker,
        order: form.order,
        issueDate: form.issueDate,
        issuedPieces: entryIssuedPieces,
        ratePerDozen: Number(form.ratePerDozen || 0),
        incompleteDozenRule: form.incompleteDozenRule,
        notes: form.notes
      });

      if (entryCompletedPieces > 0 && created.data?._id) {
        await api.post(`/stitching/${created.data._id}/return`, {
          completedPieces: entryCompletedPieces,
          rejectedPieces: 0
        });
      }

      toast.success('Stitching entry saved', `${entryIssuedPieces} pcs issued to worker.`);
      setEntryOpen(false);
      await loadAll();
    } catch (err) {
      toast.error('Save failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReturnSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!returnBatch) return;
    const rej = Number(retForm.rejectedPieces || 0);
    if (returnCompletedPieces + rej > returnBatch.issuedPieces) {
      toast.error('Invalid quantity', 'Completed + Rejected pieces cannot exceed issued pieces.');
      return;
    }
    setBusy(true);
    try {
      await api.post(`/stitching/${returnBatch._id}/return`, {
        completedPieces: returnCompletedPieces,
        rejectedPieces: rej
      });
      toast.success('Stitching output recorded', `Payment auto-calculated for ${returnCompletedPieces} pcs.`);
      setReturnBatch(null);
      await loadAll();
    } catch (err) {
      toast.error('Update failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const openPayModal = async (charge: StitchingChargeItem) => {
    setPayCharge(charge);
    setPayForm({
      amount: String(charge.outstandingAmount),
      deductAdvance: '0',
      method: 'cash',
      date: new Date().toISOString().slice(0, 10),
      notes: `Stitching payout ${charge.chargeNumber}`
    });
    if (charge.worker?._id) {
      try {
        const res = await api.get(`/workers/${charge.worker._id}/advance-balance`);
        setWorkerAdvanceBalance(Number(res.data.advanceBalance || 0));
      } catch {
        setWorkerAdvanceBalance(0);
      }
    }
  };

  const handlePaySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!payCharge) return;
    const amount = Number(payForm.amount || 0);
    if (amount <= 0) {
      toast.error('Invalid amount', 'Enter a positive payment amount.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/payments', {
        type: 'stitching',
        worker: payCharge.worker?._id,
        charge: payCharge._id,
        order: payCharge.order?._id,
        date: payForm.date,
        amount,
        advanceDeduction: Number(payForm.deductAdvance || 0),
        method: payForm.method,
        notes: payForm.notes
      });
      toast.success('Stitching payment recorded', `${money(amount)} settled for ${payCharge.worker?.name}.`);
      setPayCharge(null);
      await loadAll();
    } catch (err) {
      toast.error('Payment failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await api.delete(`/stitching/${confirmDelete._id}`);
      toast.success('Stitching entry deleted');
      setConfirmDelete(null);
      await loadAll();
    } catch (err) {
      toast.error('Delete failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns: DataColumn<StitchingBatchItem>[] = [
    {
      key: 'worker',
      header: 'Worker Name',
      render: (b) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{b.worker?.name || '—'}</p>
          <p className="text-[10px] font-mono text-slate-400">
            {b.batchNumber} · {b.order?.orderNumber || ''}
          </p>
        </div>
      )
    },
    {
      key: 'issueDate',
      header: 'Date',
      render: (b) => dateText(b.issueDate)
    },
    {
      key: 'completedPieces',
      header: 'Completed Pcs / Dozens',
      align: 'right',
      render: (b) => (
        <div className="text-right font-mono num-tabular">
          <p className="font-bold text-slate-900 dark:text-white">{b.completedPieces.toLocaleString()} pcs</p>
          <p className="text-[10px] text-[#E67E35] font-semibold">
            {round2(piecesToDozens(b.completedPieces))} dz
          </p>
        </div>
      )
    },
    {
      key: 'ratePerDozen',
      header: 'Rate / Dozen',
      align: 'right',
      render: (b) => <span className="font-mono num-tabular">{money(b.ratePerDozen)}</span>
    },
    {
      key: 'chargeAmount',
      header: 'Payment Amount',
      align: 'right',
      render: (b) => {
        const calc = calculateStitchingPayment({
          completedPieces: b.completedPieces,
          ratePerDozen: b.ratePerDozen,
          rule: b.incompleteDozenRule
        });
        return (
          <div className="text-right font-mono num-tabular">
            <p className="font-bold text-slate-900 dark:text-white">{money(b.chargeAmount || calc.paymentAmount)}</p>
            <p className="text-[10px] text-slate-400">{calc.eligibleDozens} dz × {money(b.ratePerDozen)}</p>
          </div>
        );
      }
    },
    {
      key: 'pendingPieces',
      header: 'Pending Pieces',
      align: 'right',
      render: (b) => (
        <div className="text-right font-mono num-tabular">
          <p className={`font-semibold ${b.pendingPieces > 0 ? 'text-[#E67E35]' : 'text-slate-400'}`}>
            {b.pendingPieces.toLocaleString()} pcs
          </p>
          <p className="text-[10px] text-slate-400">{formatDozenParts(b.pendingPieces)}</p>
        </div>
      )
    },
    {
      key: 'paymentStatus',
      header: 'Payment Status',
      render: (b) => {
        const chg = chargeByBatchId[b._id];
        if (!chg) return <StatusBadge status={b.status} label="Work Issued" />;
        return <StatusBadge status={chg.status} />;
      }
    },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      align: 'right',
      render: (b) => {
        const chg = chargeByBatchId[b._id];
        return (
          <div className="inline-flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setReturnBatch(b);
                setRetForm({
                  completedMode: 'pieces',
                  completedInput: String(b.completedPieces || b.issuedPieces),
                  rejectedPieces: String(b.rejectedPieces || 0)
                });
              }}
            >
              Record Return
            </Button>
            {chg && chg.outstandingAmount > 0 && (
              <Button size="sm" onClick={() => openPayModal(chg)}>
                <Wallet size={12} />
                <span>Pay</span>
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              onClick={() => openBlob(chg ? `/charges/${chg._id}/payslip` : `/stitching/${b._id}/print`)}
              title="Print Slip / Payslip"
            >
              <Printer size={13} />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setConfirmDelete(b)}
              title="Delete entry"
            >
              <Trash2 size={13} className="text-rose-500" />
            </Button>
          </div>
        );
      }
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SplitText
            text="Stitching Management"
            as="h2"
            className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
          />
          <p className="mt-0.5 text-xs text-slate-500">
            Track worker stitching output in pieces & dozens, auto-calculate stitching wages (completed dozens × rate), and settle balances.
          </p>
        </div>
        <Button size="sm" onClick={() => setEntryOpen(true)}>
          <Plus size={14} />
          <span>Add Stitching Entry</span>
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Completed Stitched"
          numericValue={stats.completedDozens}
          decimals={1}
          suffix=" dz"
          subvalue={`${stats.completedPieces.toLocaleString()} pieces completed`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Pending Stitching"
          numericValue={stats.pendingPieces}
          suffix=" pcs"
          subvalue={formatDozenParts(stats.pendingPieces)}
          icon={Clock}
          tone="amber"
        />
        <StatCard
          title="Total Stitching Charges"
          numericValue={round2(stats.totalPayable)}
          prefix="₹"
          subvalue="Auto-calculated from dozens"
          icon={Scissors}
          tone="navy"
        />
        <StatCard
          title="Outstanding Payable"
          numericValue={round2(stats.outstanding)}
          prefix="₹"
          subvalue="Pending worker settlement"
          icon={Wallet}
          tone="orange"
        />
      </div>

      <Card>
        <CardContent className="pt-4">
          <DataTable
            columns={columns}
            data={batches}
            loading={loading}
            exportFilename="patex-stitching-register"
            showPrint
            searchPlaceholder="Search worker name, batch #, order #…"
          />
        </CardContent>
      </Card>

      {/* Add Stitching Entry Dialog */}
      <FormDialog
        open={entryOpen}
        onClose={() => setEntryOpen(false)}
        title="Add Stitching Entry"
        subtitle="Issue trunks cut pieces and optionally record completed output immediately."
      >
        <form onSubmit={handleCreateEntry} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label>Worker Name *</label>
              <select
                required
                value={form.worker}
                onChange={(e) => handleWorkerChange(e.target.value)}
              >
                <option value="">Select worker…</option>
                {workers.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name} ({money(w.defaultRatePerDozen)}/dz)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Order Reference *</label>
              <select required value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })}>
                <option value="">Select order…</option>
                {orders.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.orderNumber} · {o.company?.name || 'Dollar'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Date *</label>
              <input
                type="date"
                required
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
              />
            </div>
            <div>
              <label>Rate per Dozen (₹) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.ratePerDozen}
                onChange={(e) => setForm({ ...form, ratePerDozen: e.target.value })}
              />
            </div>
            <div>
              <label className="flex items-center justify-between">
                <span>Issued Quantity ({unitMode}) *</span>
                <button
                  type="button"
                  onClick={() => setUnitMode((m) => (m === 'pieces' ? 'dozens' : 'pieces'))}
                  className="text-[10px] font-bold text-[#E67E35] hover:underline"
                >
                  Use {unitMode === 'pieces' ? 'Dozens' : 'Pieces'}
                </button>
              </label>
              <input
                type="number"
                min="1"
                step={unitMode === 'dozens' ? '0.5' : '1'}
                required
                value={form.issuedInput}
                onChange={(e) => setForm({ ...form, issuedInput: e.target.value })}
              />
            </div>
            <div>
              <label>Completed Now ({unitMode})</label>
              <input
                type="number"
                min="0"
                step={unitMode === 'dozens' ? '0.5' : '1'}
                value={form.completedNowInput}
                onChange={(e) => setForm({ ...form, completedNowInput: e.target.value })}
              />
            </div>
          </div>

          <div className="rounded-lg border border-[#FDCEAC] bg-[#FFF5EE] p-3 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-[#9A420C]">Issued Total:</span>
              <strong className="font-mono">{entryIssuedPieces} pcs ({round2(piecesToDozens(entryIssuedPieces))} dz)</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9A420C]">Auto-Calculated Payment:</span>
              <strong className="font-mono text-[#142235]">
                {money(entryPaymentPreview.paymentAmount)} ({entryPaymentPreview.eligibleDozens} dz × {money(form.ratePerDozen)})
              </strong>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button variant="outline" onClick={() => setEntryOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save Stitching Entry'}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Record Return Modal */}
      <FormDialog
        open={Boolean(returnBatch)}
        onClose={() => setReturnBatch(null)}
        title={`Record Stitching Output · ${returnBatch?.worker?.name || ''}`}
        subtitle={`Batch ${returnBatch?.batchNumber || ''} · Issued ${returnBatch?.issuedPieces || 0} pcs (${round2(piecesToDozens(returnBatch?.issuedPieces || 0))} dz)`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleReturnSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="flex items-center justify-between">
                <span>Completed ({retForm.completedMode}) *</span>
                <button
                  type="button"
                  onClick={() =>
                    setRetForm((f) => ({
                      ...f,
                      completedMode: f.completedMode === 'pieces' ? 'dozens' : 'pieces',
                      completedInput:
                        f.completedMode === 'pieces'
                          ? String(round2(piecesToDozens(Number(f.completedInput || 0))))
                          : String(dozensToPieces(Number(f.completedInput || 0)))
                    }))
                  }
                  className="text-[10px] font-bold text-[#E67E35] hover:underline"
                >
                  Switch to {retForm.completedMode === 'pieces' ? 'Dozens' : 'Pieces'}
                </button>
              </label>
              <input
                type="number"
                min="0"
                step={retForm.completedMode === 'dozens' ? '0.25' : '1'}
                required
                value={retForm.completedInput}
                onChange={(e) => setRetForm({ ...retForm, completedInput: e.target.value })}
              />
            </div>
            <div>
              <label>Rejected Pieces</label>
              <input
                type="number"
                min="0"
                value={retForm.rejectedPieces}
                onChange={(e) => setRetForm({ ...retForm, rejectedPieces: e.target.value })}
              />
            </div>
          </div>

          {returnPaymentPreview && (
            <div className="rounded-lg border border-slate-200 bg-[#F7F8FA] p-3 text-xs space-y-1 dark:border-slate-700 dark:bg-[#0E1826]">
              <div className="flex justify-between">
                <span>Completed Pieces / Dozens:</span>
                <strong className="font-mono">
                  {returnPaymentPreview.completedPieces} pcs ({returnPaymentPreview.completedDozens} dz)
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Eligible Dozens × Rate:</span>
                <strong className="font-mono">
                  {returnPaymentPreview.eligibleDozens} dz × {money(returnPaymentPreview.ratePerDozen)}
                </strong>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1.5 dark:border-slate-700">
                <span className="font-bold">Calculated Payment:</span>
                <strong className="font-mono text-sm text-[#E67E35]">
                  {money(returnPaymentPreview.paymentAmount)}
                </strong>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button variant="outline" onClick={() => setReturnBatch(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Calculating…' : 'Save Output & Wage'}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Pay Stitching Charge Modal */}
      <FormDialog
        open={Boolean(payCharge)}
        onClose={() => setPayCharge(null)}
        title={`Pay Worker · ${payCharge?.worker?.name || ''}`}
        subtitle={`Charge ${payCharge?.chargeNumber || ''} · Outstanding ${money(payCharge?.outstandingAmount)}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handlePaySubmit} className="space-y-4">
          {workerAdvanceBalance > 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
              Pending Advance Balance: <strong>{money(workerAdvanceBalance)}</strong>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>Settlement Amount (₹) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                max={payCharge?.outstandingAmount}
                required
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
              />
            </div>
            <div>
              <label>Deduct Advance (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                max={Math.min(workerAdvanceBalance, Number(payForm.amount || 0))}
                value={payForm.deductAdvance}
                onChange={(e) => setPayForm({ ...payForm, deductAdvance: e.target.value })}
              />
            </div>
            <div>
              <label>Payment Date</label>
              <input
                type="date"
                value={payForm.date}
                onChange={(e) => setPayForm({ ...payForm, date: e.target.value })}
              />
            </div>
            <div>
              <label>Method</label>
              <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="bank">Bank Transfer</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button variant="outline" onClick={() => setPayCharge(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Paying…' : 'Confirm Payment'}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete Stitching Entry"
        description={`Delete stitching batch ${confirmDelete?.batchNumber}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
