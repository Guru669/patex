import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Boxes,
  Calculator,
  CheckCircle2,
  PackageCheck,
  Plus,
  Trash2,
  Wallet
} from 'lucide-react';
import api from '../api';
import { dateText, errorMessage, money } from '../lib/format';
import {
  PACKING_PIECES_PER_UNIT,
  calculatePackingSummary,
  round2,
  type PackingEntryMode
} from '../lib/calculations';
import type { OrderRef, PackingBatchItem, SettingsData, WorkerItem } from '../types/erp';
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

export default function Packing() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [packs, setPacks] = useState<PackingBatchItem[]>([]);
  const [orders, setOrders] = useState<OrderRef[]>([]);
  const [workers, setWorkers] = useState<WorkerItem[]>([]);
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [payBatch, setPayBatch] = useState<PackingBatchItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<PackingBatchItem | null>(null);

  const [mode, setMode] = useState<PackingEntryMode>('dozens');
  const [form, setForm] = useState({
    order: '',
    worker: '',
    packingReference: '',
    packingDate: new Date().toISOString().slice(0, 10),
    dozens: '10',
    bulkQuantity: '120',
    pieces: '120',
    piecesPerPacket: '10',
    packetsPerBox: '12',
    packetCountOverride: '',
    boxCountOverride: '',
    packingRate: '0',
    rejectedPieces: '0',
    isCorrection: false,
    notes: ''
  });

  const [payForm, setPayForm] = useState({
    amount: '',
    method: 'cash',
    date: new Date().toISOString().slice(0, 10),
    notes: ''
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [pRes, oRes, wRes, sRes] = await Promise.all([
        api.get('/packing', { params: { limit: 150 } }),
        api.get('/orders', { params: { limit: 100 } }),
        api.get('/workers', { params: { status: 'active', limit: 100 } }),
        api.get('/settings')
      ]);
      const packList: PackingBatchItem[] = pRes.data.items || [];
      const orderList: OrderRef[] = (oRes.data.items || []).filter(
        (o: OrderRef) => !['Draft', 'Cancelled'].includes(o.status)
      );
      const workerList: WorkerItem[] = wRes.data.items || [];
      const sett: SettingsData = sRes.data;

      setPacks(packList);
      setOrders(orderList);
      setWorkers(workerList);
      setSettings(sett);

      setForm((prev) => ({
        ...prev,
        order: prev.order || orderList[0]?._id || '',
        packingRate:
          prev.packingRate !== '0'
            ? prev.packingRate
            : String(sett?.defaultPackingRate || 0)
      }));
    } catch (err) {
      toast.error('Failed to load packing records', errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (searchParams.get('action') === 'new') {
      setCreateOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleWorkerSelect = (workerId: string) => {
    const w = workers.find((item) => item._id === workerId);
    setForm((prev) => ({
      ...prev,
      worker: workerId,
      packingReference: w ? w.name : prev.packingReference,
      packingRate:
        w && Number(w.defaultPackingRate) > 0
          ? String(w.defaultPackingRate)
          : String(settings?.defaultPackingRate || prev.packingRate)
    }));
  };

  const selectedOrder = useMemo(
    () => orders.find((o) => o._id === form.order) || null,
    [orders, form.order]
  );

  const eligibleForPacking = useMemo(() => {
    if (!selectedOrder) return 0;
    return Math.max(
      0,
      Number(selectedOrder.quantities?.stitchedPieces || 0) -
        Number(selectedOrder.quantities?.packedPieces || 0)
    );
  }, [selectedOrder]);

  const calc = useMemo(
    () =>
      calculatePackingSummary({
        mode,
        dozens: Number(form.dozens || 0),
        bulkQuantity: Number(form.bulkQuantity || 0),
        pieces: Number(form.pieces || 0),
        piecesPerPacket: Number(form.piecesPerPacket || 10),
        packetsPerBox: Number(form.packetsPerBox || 12),
        packingRate: Number(form.packingRate || 0)
      }),
    [mode, form]
  );

  const finalPacketCount =
    form.packetCountOverride !== '' ? Number(form.packetCountOverride) : calc.packetsCount;
  const finalBoxCount =
    form.boxCountOverride !== '' ? Number(form.boxCountOverride) : calc.boxesCount;

  const stats = useMemo(() => {
    const totalPieces = packs.reduce((s, p) => s + Number(p.piecesPacked || 0), 0);
    const totalBoxes = packs.reduce((s, p) => s + Number(p.cartonCount || 0), 0);
    const totalPayable = packs.reduce((s, p) => s + Number(p.payableAmount || 0), 0);
    const totalPaid = packs.reduce((s, p) => s + Number(p.paidAmount || 0), 0);
    return {
      totalPieces,
      totalDozens: round2(totalPieces / 12),
      totalUnits: round2(totalPieces / PACKING_PIECES_PER_UNIT),
      totalBoxes,
      outstanding: Math.max(0, round2(totalPayable - totalPaid))
    };
  }, [packs]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.order) {
      toast.error('Order required', 'Select an eligible stitched trunks order.');
      return;
    }
    if (calc.piecesPacked <= 0) {
      toast.error('Invalid quantity', 'Packed pieces must be greater than zero.');
      return;
    }
    if (!form.isCorrection && calc.piecesPacked > eligibleForPacking) {
      toast.error(
        'Insufficient stitched stock',
        `Only ${eligibleForPacking} stitched pieces are unpacked on this order. Enable correction override if intentional.`
      );
      return;
    }
    setBusy(true);
    try {
      await api.post('/packing', {
        order: form.order,
        worker: form.worker || undefined,
        packingReference: form.packingReference || undefined,
        packingDate: form.packingDate,
        packingMode: mode,
        piecesPacked: calc.piecesPacked,
        dozensPacked: calc.completedDozens,
        bulkQuantity: mode === 'bulk' ? calc.piecesPacked : 0,
        piecesPerPacket: Number(form.piecesPerPacket || 10),
        packetCount: finalPacketCount,
        piecesPerPackage: Number(form.piecesPerPacket || 10) * Number(form.packetsPerBox || 12),
        cartonCount: finalBoxCount,
        packingRate: Number(form.packingRate || 0),
        rejectedPieces: Number(form.rejectedPieces || 0),
        isCorrection: form.isCorrection,
        notes: form.notes
      });
      toast.success(
        'Packing entry recorded',
        `${calc.piecesPacked} pcs (${calc.packingUnits} units @ 10 pcs/unit) = ${money(calc.payableAmount)}.`
      );
      setCreateOpen(false);
      await loadAll();
    } catch (err) {
      toast.error('Packing save failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePaySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!payBatch) return;
    const amt = Number(payForm.amount || 0);
    if (amt <= 0) {
      toast.error('Invalid amount', 'Enter a positive payment amount.');
      return;
    }
    setBusy(true);
    try {
      await api.post(`/packing/${payBatch._id}/pay`, {
        amount: amt,
        method: payForm.method,
        date: payForm.date,
        notes: payForm.notes
      });
      toast.success('Packing payment recorded', `${money(amt)} paid for ${payBatch.packingNumber}.`);
      setPayBatch(null);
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
      await api.delete(`/packing/${confirmDelete._id}`);
      toast.success('Packing entry deleted');
      setConfirmDelete(null);
      await loadAll();
    } catch (err) {
      toast.error('Delete failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns: DataColumn<PackingBatchItem>[] = [
    {
      key: 'packingDate',
      header: 'Date / Ref',
      render: (p) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{dateText(p.packingDate)}</p>
          <p className="text-[10px] font-mono text-slate-400">
            {p.packingNumber} · {p.order?.orderNumber || ''}
          </p>
        </div>
      )
    },
    {
      key: 'packingReference',
      header: 'Worker / Packing Ref',
      render: (p) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-100">
            {p.worker?.name || p.packingReference || 'Packing Team'}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            Mode: {p.packingMode || 'pieces'}
          </p>
        </div>
      )
    },
    {
      key: 'piecesPacked',
      header: 'Packed Pcs / Dozens',
      align: 'right',
      render: (p) => (
        <div className="text-right font-mono num-tabular">
          <p className="font-bold text-slate-900 dark:text-white">{p.piecesPacked.toLocaleString()} pcs</p>
          <p className="text-[10px] text-slate-400">
            {round2(p.dozensPacked)} dz{p.bulkQuantity ? ` · Bulk ${p.bulkQuantity}` : ''}
          </p>
        </div>
      )
    },
    {
      key: 'packetCount',
      header: 'Packets / Boxes',
      align: 'right',
      render: (p) => (
        <span className="font-mono num-tabular text-slate-600 dark:text-slate-300">
          {p.packetCount || 0} pkt · {p.cartonCount || 0} box
        </span>
      )
    },
    {
      key: 'packingUnits',
      header: 'Units (10 pcs) × Rate',
      align: 'right',
      render: (p) => {
        const units = p.packingUnits ?? round2(p.piecesPacked / PACKING_PIECES_PER_UNIT);
        return (
          <span className="font-mono num-tabular">
            {units} × {money(p.packingRate)}
          </span>
        );
      }
    },
    {
      key: 'payableAmount',
      header: 'Payable Amount',
      align: 'right',
      render: (p) => (
        <div className="text-right font-mono num-tabular">
          <p className="font-bold text-slate-900 dark:text-white">{money(p.payableAmount)}</p>
          {p.paidAmount > 0 && (
            <p className="text-[10px] text-emerald-600">Paid {money(p.paidAmount)}</p>
          )}
        </div>
      )
    },
    {
      key: 'paymentStatus',
      header: 'Status',
      render: (p) => <StatusBadge status={p.paymentStatus || 'unpaid'} />
    },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      align: 'right',
      render: (p) => {
        const outstanding = round2(Number(p.payableAmount || 0) - Number(p.paidAmount || 0));
        return (
          <div className="inline-flex items-center gap-1">
            {outstanding > 0 && (
              <Button
                size="sm"
                onClick={() => {
                  setPayBatch(p);
                  setPayForm({
                    amount: String(outstanding),
                    method: 'cash',
                    date: new Date().toISOString().slice(0, 10),
                    notes: `Packing settlement ${p.packingNumber}`
                  });
                }}
              >
                <Wallet size={12} />
                <span>Pay</span>
              </Button>
            )}
            <Button
              size="icon"
              variant="ghost"
              onClick={() => setConfirmDelete(p)}
              title="Delete packing entry"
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
            text="Packing Management"
            as="h2"
            className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
          />
          <p className="mt-0.5 text-xs text-slate-500">
            Pack stitched trunks in finalized dozens or bulk quantities. Billing rule:{' '}
            <strong className="text-[#E67E35]">10 pieces = 1 packing-rate unit</strong>.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus size={14} />
          <span>Add Packing Entry</span>
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Packed Pieces"
          numericValue={stats.totalPieces}
          subvalue={`${stats.totalDozens} finalized dozens`}
          icon={PackageCheck}
          tone="orange"
        />
        <StatCard
          title="Packing Rate Units"
          numericValue={stats.totalUnits}
          decimals={1}
          suffix=" units"
          subvalue="10 pieces = 1 unit"
          icon={Calculator}
          tone="navy"
        />
        <StatCard
          title="Total Boxes Packed"
          numericValue={stats.totalBoxes}
          subvalue="Master cartons ready"
          icon={Boxes}
          tone="green"
        />
        <StatCard
          title="Packing Payable Due"
          numericValue={stats.outstanding}
          prefix="₹"
          subvalue="Pending packing payout"
          icon={Wallet}
          tone={stats.outstanding > 0 ? 'amber' : 'blue'}
        />
      </div>

      <Card>
        <CardContent className="pt-4">
          <DataTable
            columns={columns}
            data={packs}
            loading={loading}
            exportFilename="patex-packing-batches"
            showPrint
            searchPlaceholder="Search packing #, worker, order #…"
          />
        </CardContent>
      </Card>

      {/* Add Packing Entry Dialog */}
      <FormDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Packing Entry"
        subtitle="Rule: 10 pieces = 1 packing-rate unit. Supports finalized dozens or bulk quantities."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {/* Mode Selector */}
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-[#F7F8FA] p-1.5 dark:border-slate-700 dark:bg-[#0E1826]">
            {[
              { id: 'dozens', label: 'Finalized Dozens (× 12 pcs)' },
              { id: 'bulk', label: 'Bulk Packing Quantity (pcs)' },
              { id: 'pieces', label: 'Exact Pieces' }
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id as PackingEntryMode)}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === m.id
                    ? 'bg-[#142235] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label>Order (Stitched Stock) *</label>
              <select required value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })}>
                <option value="">Select order…</option>
                {orders.map((o) => {
                  const avail = Math.max(
                    0,
                    Number(o.quantities?.stitchedPieces || 0) - Number(o.quantities?.packedPieces || 0)
                  );
                  return (
                    <option key={o._id} value={o._id}>
                      {o.orderNumber} · {o.company?.name || 'Dollar'} (Unpacked: {avail} pcs)
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label>Packing Worker / Reference</label>
              <div className="flex gap-2">
                <select
                  value={form.worker}
                  onChange={(e) => handleWorkerSelect(e.target.value)}
                  className="flex-1"
                >
                  <option value="">External / Reference only</option>
                  {workers.map((w) => (
                    <option key={w._id} value={w._id}>
                      {w.name} ({w.workType || 'stitching'})
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Ref name"
                  value={form.packingReference}
                  onChange={(e) => setForm({ ...form, packingReference: e.target.value })}
                  className="flex-1"
                />
              </div>
            </div>
            <div>
              <label>Packing Date *</label>
              <input
                type="date"
                required
                value={form.packingDate}
                onChange={(e) => setForm({ ...form, packingDate: e.target.value })}
              />
            </div>

            {mode === 'dozens' && (
              <div>
                <label>Completed Dozens *</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  required
                  value={form.dozens}
                  onChange={(e) => setForm({ ...form, dozens: e.target.value })}
                />
              </div>
            )}
            {mode === 'bulk' && (
              <div>
                <label>Bulk Packing Quantity (Pieces) *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.bulkQuantity}
                  onChange={(e) => setForm({ ...form, bulkQuantity: e.target.value })}
                />
              </div>
            )}
            {mode === 'pieces' && (
              <div>
                <label>Pieces Packed *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={form.pieces}
                  onChange={(e) => setForm({ ...form, pieces: e.target.value })}
                />
              </div>
            )}

            <div>
              <label>Packing Rate per 10 Pieces (₹) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={form.packingRate}
                onChange={(e) => setForm({ ...form, packingRate: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label>Packets</label>
                <input
                  type="number"
                  min="0"
                  placeholder={String(calc.packetsCount)}
                  value={form.packetCountOverride}
                  onChange={(e) => setForm({ ...form, packetCountOverride: e.target.value })}
                />
              </div>
              <div>
                <label>Boxes</label>
                <input
                  type="number"
                  min="0"
                  placeholder={String(calc.boxesCount)}
                  value={form.boxCountOverride}
                  onChange={(e) => setForm({ ...form, boxCountOverride: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Live Calculation Card */}
          <div className="rounded-lg border border-[#FDCEAC] bg-[#FFF5EE] p-3.5 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#9A420C]">Eligible Stitched Stock on Order:</span>
              <strong className="font-mono">{eligibleForPacking.toLocaleString()} pcs</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9A420C]">Total Packed Volume:</span>
              <strong className="font-mono">
                {calc.piecesPacked.toLocaleString()} pcs ({calc.completedDozens} dz)
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9A420C]">Packing Rate Units (pieces ÷ 10):</span>
              <strong className="font-mono">
                {calc.packingUnits} units × {money(calc.packingRate)}
              </strong>
            </div>
            <div className="flex justify-between border-t border-[#FDCEAC] pt-1.5">
              <span className="font-bold text-[#142235]">Auto-Calculated Payable Amount:</span>
              <strong className="font-mono text-sm font-extrabold text-[#E67E35]">
                {money(calc.payableAmount)}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="!mb-0 flex items-center gap-2 !normal-case !text-xs font-medium text-slate-600">
              <input
                type="checkbox"
                className="!w-auto"
                checked={form.isCorrection}
                onChange={(e) => setForm({ ...form, isCorrection: e.target.checked })}
              />
              Allow correction if exceeding stitched stock
            </label>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? 'Saving…' : 'Save Packing Entry'}
              </Button>
            </div>
          </div>
        </form>
      </FormDialog>

      {/* Settle Packing Payment */}
      <FormDialog
        open={Boolean(payBatch)}
        onClose={() => setPayBatch(null)}
        title={`Pay Packing Charge · ${payBatch?.packingNumber || ''}`}
        subtitle={`${payBatch?.piecesPacked || 0} pcs (${payBatch?.packingUnits || 0} units @ 10 pcs/unit)`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handlePaySubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>Amount (₹) *</label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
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
          <div>
            <label>Payment Date</label>
            <input
              type="date"
              value={payForm.date}
              onChange={(e) => setPayForm({ ...payForm, date: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button variant="outline" onClick={() => setPayBatch(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Recording…' : 'Confirm Payout'}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete Packing Entry"
        description={`Delete packing batch ${confirmDelete?.packingNumber}?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
