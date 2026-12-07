import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Factory,
  Plus,
  RefreshCw,
  Trash2
} from 'lucide-react';
import api from '../api';
import { dateText, errorMessage } from '../lib/format';
import {
  calculateProductionMetrics,
  dozensToPieces,
  formatDozenParts,
  piecesToDozens,
  round2
} from '../lib/calculations';
import type { MaterialItem, OrderRef, StitchingBatchItem, WorkerItem } from '../types/erp';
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

export default function Production() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [batches, setBatches] = useState<StitchingBatchItem[]>([]);
  const [orders, setOrders] = useState<OrderRef[]>([]);
  const [workers, setWorkers] = useState<WorkerItem[]>([]);
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [receipts, setReceipts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [updateBatch, setUpdateBatch] = useState<StitchingBatchItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<StitchingBatchItem | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const [entryMode, setEntryMode] = useState<'pieces' | 'dozens'>('pieces');
  const [form, setForm] = useState({
    order: '',
    worker: '',
    bundleRef: '',
    issueDate: new Date().toISOString().slice(0, 10),
    expectedReturnDate: '',
    quantityInput: '120',
    materialId: '',
    materialQty: '',
    notes: ''
  });

  const [returnForm, setReturnForm] = useState({
    completedPieces: '0',
    rejectedPieces: '0',
    wastageQty: '0',
    wastageMaterialId: ''
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [bRes, oRes, wRes, mRes, rRes] = await Promise.all([
        api.get('/stitching', { params: { limit: 150 } }),
        api.get('/orders', { params: { limit: 100 } }),
        api.get('/workers', { params: { status: 'active', limit: 100 } }),
        api.get('/inventory/balances'),
        api.get('/receipts', { params: { limit: 50 } })
      ]);
      const batchList: StitchingBatchItem[] = bRes.data.items || [];
      const orderList: OrderRef[] = (oRes.data.items || []).filter(
        (o: OrderRef) => !['Draft', 'Cancelled'].includes(o.status)
      );
      const workerList: WorkerItem[] = wRes.data.items || [];
      const matList: MaterialItem[] = mRes.data.items || [];

      setBatches(batchList);
      setOrders(orderList);
      setWorkers(workerList);
      setMaterials(matList);
      setReceipts(rRes.data.items || []);

      if (!form.order && orderList.length) setForm((f) => ({ ...f, order: orderList[0]._id }));
      if (!form.worker && workerList.length) setForm((f) => ({ ...f, worker: workerList[0]._id }));
    } catch (err) {
      toast.error('Failed to load production floor data', errorMessage(err));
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

  const resolvedIssuedPieces = useMemo(() => {
    const val = Number(form.quantityInput || 0);
    return entryMode === 'dozens' ? dozensToPieces(val) : Math.round(val);
  }, [form.quantityInput, entryMode]);

  const returnMetrics = useMemo(() => {
    if (!updateBatch) return null;
    return calculateProductionMetrics({
      totalPieces: updateBatch.issuedPieces,
      completedPieces: Number(returnForm.completedPieces || 0),
      rejectedPieces: Number(returnForm.rejectedPieces || 0),
      wastage: Number(returnForm.wastageQty || 0)
    });
  }, [updateBatch, returnForm]);

  const filteredBatches = useMemo(() => {
    if (statusFilter === 'all') return batches;
    return batches.filter((b) => b.status === statusFilter);
  }, [batches, statusFilter]);

  const totals = useMemo(() => {
    const total = batches.reduce((s, b) => s + Number(b.issuedPieces || 0), 0);
    const completed = batches.reduce((s, b) => s + Number(b.completedPieces || 0), 0);
    const rejected = batches.reduce((s, b) => s + Number(b.rejectedPieces || 0), 0);
    const pending = batches.reduce((s, b) => s + Number(b.pendingPieces || 0), 0);
    return calculateProductionMetrics({ totalPieces: total, completedPieces: completed, rejectedPieces: rejected, wastage: rejected });
  }, [batches]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.order || !form.worker) {
      toast.error('Missing selection', 'Select both a confirmed Trunks Order and a Worker.');
      return;
    }
    if (resolvedIssuedPieces <= 0) {
      toast.error('Invalid quantity', 'Total pieces must be greater than zero.');
      return;
    }
    setBusy(true);
    try {
      const noteParts = [
        form.bundleRef ? `Bundle: ${form.bundleRef}` : '',
        form.notes
      ].filter(Boolean);

      await api.post('/stitching', {
        order: form.order,
        worker: form.worker,
        issueDate: form.issueDate,
        expectedReturnDate: form.expectedReturnDate || undefined,
        issuedPieces: resolvedIssuedPieces,
        materials:
          form.materialId && Number(form.materialQty) > 0
            ? [{ material: form.materialId, quantity: Number(form.materialQty), unit: 'pieces' }]
            : [],
        notes: noteParts.join(' · ')
      });
      toast.success('Production entry created', `${resolvedIssuedPieces} pieces (${round2(piecesToDozens(resolvedIssuedPieces))} dz) issued.`);
      setCreateOpen(false);
      await loadAll();
    } catch (err) {
      toast.error('Creation failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReturnUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!updateBatch) return;
    const comp = Number(returnForm.completedPieces || 0);
    const rej = Number(returnForm.rejectedPieces || 0);
    if (comp + rej > updateBatch.issuedPieces) {
      toast.error('Exceeds batch volume', `Completed + Rejected (${comp + rej}) cannot exceed ${updateBatch.issuedPieces} pcs.`);
      return;
    }
    setBusy(true);
    try {
      await api.post(`/stitching/${updateBatch._id}/return`, {
        completedPieces: comp,
        rejectedPieces: rej
      });
      if (Number(returnForm.wastageQty || 0) > 0 && returnForm.wastageMaterialId) {
        await api.post('/inventory/adjust', {
          material: returnForm.wastageMaterialId,
          type: 'wastage',
          quantity: Number(returnForm.wastageQty),
          order: updateBatch.order?._id,
          notes: `Production wastage on ${updateBatch.batchNumber}`
        });
      }
      toast.success('Production progress updated', `${updateBatch.batchNumber} saved.`);
      setUpdateBatch(null);
      await loadAll();
    } catch (err) {
      toast.error('Update failed', errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setBusy(true);
    try {
      await api.delete(`/stitching/${confirmDelete._id}`);
      toast.success('Production entry deleted');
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
      key: 'issueDate',
      header: 'Production Date',
      render: (b) => (
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{dateText(b.issueDate)}</p>
          <p className="text-[10px] font-mono text-slate-400">{b.batchNumber}</p>
        </div>
      )
    },
    {
      key: 'bundleRef',
      header: 'Bundle / Order Reference',
      render: (b) => (
        <div>
          <p className="font-semibold text-slate-800 dark:text-slate-100">{b.order?.orderNumber || '—'}</p>
          <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
            {b.notes || b.worker?.name || 'Dollar Cut Lot'}
          </p>
        </div>
      )
    },
    {
      key: 'issuedPieces',
      header: 'Total Pieces',
      align: 'right',
      render: (b) => (
        <div className="text-right font-mono num-tabular">
          <p className="font-bold">{b.issuedPieces.toLocaleString()} pcs</p>
          <p className="text-[10px] text-slate-400">{round2(piecesToDozens(b.issuedPieces))} dz</p>
        </div>
      )
    },
    {
      key: 'completedPieces',
      header: 'Completed',
      align: 'right',
      render: (b) => (
        <span className="font-mono font-semibold text-emerald-600 num-tabular">
          {b.completedPieces.toLocaleString()} pcs
        </span>
      )
    },
    {
      key: 'rejectedPieces',
      header: 'Rejected / Wastage',
      align: 'right',
      render: (b) => (
        <span className={`font-mono num-tabular ${b.rejectedPieces > 0 ? 'font-semibold text-rose-600' : 'text-slate-400'}`}>
          {b.rejectedPieces} pcs
        </span>
      )
    },
    {
      key: 'pendingPieces',
      header: 'Pending Qty',
      align: 'right',
      render: (b) => (
        <div className="text-right font-mono num-tabular">
          <p className={`font-bold ${b.pendingPieces > 0 ? 'text-[#E67E35]' : 'text-slate-400'}`}>
            {b.pendingPieces.toLocaleString()} pcs
          </p>
          <p className="text-[10px] text-slate-400">{formatDozenParts(b.pendingPieces)}</p>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Production Status',
      render: (b) => <StatusBadge status={b.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      sortable: false,
      align: 'right',
      render: (b) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setUpdateBatch(b);
              setReturnForm({
                completedPieces: String(b.completedPieces || 0),
                rejectedPieces: String(b.rejectedPieces || 0),
                wastageQty: '0',
                wastageMaterialId: materials[0]?._id || ''
              });
            }}
          >
            <RefreshCw size={12} />
            <span>Update Output</span>
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => setConfirmDelete(b)}
            title="Delete entry"
          >
            <Trash2 size={14} className="text-rose-500" />
          </Button>
        </div>
      )
    }
  ];

  const bundleOptions = useMemo(() => {
    return receipts.flatMap((r) =>
      (r.items || []).map((it: any) => it.bundleId || r.receiptNumber)
    );
  }, [receipts]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <SplitText
            text="Production Floor Tracking"
            as="h2"
            className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white"
          />
          <p className="mt-0.5 text-xs text-slate-500">
            Track Dollar trunks lots from cut-bundle allocation to completed, rejected, wastage, and pending quantities.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus size={14} />
          <span>New Production Entry</span>
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Floor Volume"
          numericValue={totals.totalPieces}
          suffix=" pcs"
          subvalue={`${totals.totalDozens} dozens allocated`}
          icon={Factory}
          tone="navy"
        />
        <StatCard
          title="Completed Pieces"
          numericValue={totals.completedPieces}
          suffix=" pcs"
          subvalue={`${totals.completionPct}% completion rate`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          title="Pending Quantity"
          numericValue={totals.pendingPieces}
          suffix=" pcs"
          subvalue={formatDozenParts(totals.pendingPieces)}
          icon={Clock}
          tone="orange"
        />
        <StatCard
          title="Rejected / Wastage"
          numericValue={totals.rejectedPieces}
          suffix=" pcs"
          subvalue="Quality rejections"
          icon={AlertTriangle}
          tone={totals.rejectedPieces > 0 ? 'red' : 'blue'}
        />
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: 'all', label: 'All Lots' },
          { id: 'issued', label: 'In Progress' },
          { id: 'partial_return', label: 'Partial Return' },
          { id: 'completed', label: 'Completed' }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === f.id
                ? 'bg-[#142235] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 dark:bg-[#111C2D] dark:border-slate-700 dark:text-slate-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-4">
          <DataTable
            columns={columns}
            data={filteredBatches}
            loading={loading}
            exportFilename="patex-production-floor"
            showPrint
            searchPlaceholder="Search batch, order, bundle reference…"
          />
        </CardContent>
      </Card>

      {/* New Production Entry Modal */}
      <FormDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Production Entry"
        subtitle="Assign Dollar cut trunks bundles into production. Supports pieces or dozens."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label>Order Reference *</label>
              <select required value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })}>
                <option value="">Select confirmed order…</option>
                {orders.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.orderNumber} · {o.company?.name || 'Dollar'} ({o.quantities?.orderedPieces || 0} pcs)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Assigned Worker / Unit *</label>
              <select required value={form.worker} onChange={(e) => setForm({ ...form, worker: e.target.value })}>
                <option value="">Select worker…</option>
                {workers.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name} ({w.workerId})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label>Production Date *</label>
              <input
                type="date"
                required
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
              />
            </div>
            <div>
              <label>Bundle Reference (Dollar Lot)</label>
              <input
                list="dollar-bundle-suggestions"
                placeholder="e.g. RCV-0012 / Lot-A"
                value={form.bundleRef}
                onChange={(e) => setForm({ ...form, bundleRef: e.target.value })}
              />
              <datalist id="dollar-bundle-suggestions">
                {bundleOptions.map((b, i) => (
                  <option key={i} value={b} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="flex items-center justify-between">
                <span>Quantity ({entryMode === 'pieces' ? 'Pieces' : 'Dozens'}) *</span>
                <button
                  type="button"
                  onClick={() => setEntryMode((m) => (m === 'pieces' ? 'dozens' : 'pieces'))}
                  className="text-[10px] font-bold text-[#E67E35] hover:underline"
                >
                  Switch to {entryMode === 'pieces' ? 'Dozens' : 'Pieces'}
                </button>
              </label>
              <input
                type="number"
                min="1"
                step={entryMode === 'dozens' ? '0.5' : '1'}
                required
                value={form.quantityInput}
                onChange={(e) => setForm({ ...form, quantityInput: e.target.value })}
              />
            </div>
            <div>
              <label>Allocate Material Stock (Optional)</label>
              <div className="flex gap-2">
                <select
                  value={form.materialId}
                  onChange={(e) => setForm({ ...form, materialId: e.target.value })}
                  className="flex-1"
                >
                  <option value="">None</option>
                  {materials.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.onHand})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  placeholder="Qty"
                  className="!w-24"
                  value={form.materialQty}
                  onChange={(e) => setForm({ ...form, materialQty: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-[#FDCEAC] bg-[#FFF5EE] p-3 text-xs flex items-center justify-between">
            <span className="font-semibold text-[#9A420C]">Total Production Allocation:</span>
            <span className="font-mono font-bold text-[#142235]">
              {resolvedIssuedPieces.toLocaleString()} pieces ({round2(piecesToDozens(resolvedIssuedPieces))} dozens)
            </span>
          </div>

          <div>
            <label>Floor Notes</label>
            <input
              placeholder="Size breakdown or stitching instructions"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Creating…' : 'Start Production Lot'}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Update Production Output Modal */}
      <FormDialog
        open={Boolean(updateBatch)}
        onClose={() => setUpdateBatch(null)}
        title={`Update Output · ${updateBatch?.batchNumber || ''}`}
        subtitle={`Issued ${updateBatch?.issuedPieces || 0} pcs (${formatDozenParts(updateBatch?.issuedPieces || 0)})`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleReturnUpdate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label>Completed Pieces *</label>
              <input
                type="number"
                min="0"
                max={updateBatch?.issuedPieces}
                required
                value={returnForm.completedPieces}
                onChange={(e) => setReturnForm({ ...returnForm, completedPieces: e.target.value })}
              />
            </div>
            <div>
              <label>Rejected Pieces</label>
              <input
                type="number"
                min="0"
                max={updateBatch?.issuedPieces}
                value={returnForm.rejectedPieces}
                onChange={(e) => setReturnForm({ ...returnForm, rejectedPieces: e.target.value })}
              />
            </div>
            <div>
              <label>Material Wastage (Optional)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={returnForm.wastageQty}
                onChange={(e) => setReturnForm({ ...returnForm, wastageQty: e.target.value })}
              />
            </div>
            <div>
              <label>Wastage Material</label>
              <select
                value={returnForm.wastageMaterialId}
                onChange={(e) => setReturnForm({ ...returnForm, wastageMaterialId: e.target.value })}
              >
                <option value="">Select material…</option>
                {materials.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {returnMetrics && (
            <div className="rounded-lg border border-slate-200 bg-[#F7F8FA] p-3 text-xs space-y-1 dark:border-slate-700 dark:bg-[#0E1826]">
              <div className="flex justify-between">
                <span>Completed Dozens:</span>
                <strong className="font-mono">{returnMetrics.completedDozens} dz</strong>
              </div>
              <div className="flex justify-between">
                <span>Remaining Pending Qty:</span>
                <strong className="font-mono text-[#E67E35]">
                  {returnMetrics.pendingPieces} pcs ({formatDozenParts(returnMetrics.pendingPieces)})
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Completion Progress:</span>
                <strong className="font-mono">{returnMetrics.completionPct}%</strong>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button variant="outline" onClick={() => setUpdateBatch(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving…' : 'Save Production Progress'}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete Production Entry"
        description={`Delete production batch ${confirmDelete?.batchNumber}? This action cannot be undone.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
