import { useEffect, useState, useCallback } from 'react';
import { CheckCircle2, Circle, Clock, AlertCircle, Scissors } from 'lucide-react';
import api, { openBlob } from '../api';
import { Badge, Button, Card, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination, statusTone } from '../components/UI';
import { errorMessage, dateText, money, qty } from '../lib/format';

// ── Dozen helpers ─────────────────────────────────────────────────────────────
function toDozens(pieces) {
  if (!pieces) return '0.0';
  return (pieces / 12).toFixed(2);
}

function dozenLabel(pieces) {
  const full = Math.floor(pieces / 12);
  const rem  = pieces % 12;
  if (rem === 0) return `${full} dz`;
  return `${full} dz ${rem} pcs`;
}

function completionPercent(batch) {
  if (!batch.issuedPieces) return 0;
  return Math.min(100, Math.round(((batch.completedPieces || 0) / batch.issuedPieces) * 100));
}

function StitchingStatusIcon({ status }) {
  if (status === 'completed')
    return <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />;
  if (status === 'partial_return')
    return <Clock size={16} className="text-amber-500 shrink-0" />;
  if (status === 'cancelled')
    return <AlertCircle size={16} className="text-rose-500 shrink-0" />;
  return <Circle size={16} className="text-slate-400 shrink-0" />;
}

// ── Progress Bar ──────────────────────────────────────────────────────────────
function ProgressBar({ percent, status }) {
  const color =
    status === 'completed'
      ? 'bg-emerald-500'
      : status === 'partial_return'
      ? 'bg-amber-400'
      : 'bg-slate-300 dark:bg-slate-700';
  return (
    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-500 ${color}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

// ── Dozens Badge ──────────────────────────────────────────────────────────────
function DozenBadge({ pieces, label, colorClass = 'text-slate-700 dark:text-slate-200' }) {
  if (!pieces && pieces !== 0) return null;
  return (
    <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 px-2 py-1.5 text-center">
      <p className="text-[10px] text-slate-400 uppercase tracking-wider">{label}</p>
      <p className={`font-mono font-bold text-sm ${colorClass}`}>{qty(pieces)}</p>
      <p className="text-[10px] text-slate-400 font-mono">{dozenLabel(pieces)}</p>
    </div>
  );
}

// ── Stitching Entry Card (per batch) ──────────────────────────────────────────
function StitchingEntryCard({ batch, onUpdate }) {
  const percent     = completionPercent(batch);
  const isComplete  = batch.status === 'completed';
  const isCancelled = batch.status === 'cancelled';
  const completedDz = Number(batch.completedPieces || 0);
  const issuedDz    = Number(batch.issuedPieces    || 0);
  const pendingPcs  = batch.pendingPieces ?? (issuedDz - completedDz);

  return (
    <Card
      className={`flex flex-col gap-3 ${
        isComplete
          ? 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/30 dark:bg-emerald-950/10'
          : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <StitchingStatusIcon status={batch.status} />
          <div className="min-w-0">
            <p className="font-bold text-slate-800 dark:text-slate-100 text-sm truncate">
              {batch.batchNumber}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {batch.worker?.name}
            </p>
          </div>
        </div>
        <Badge tone={statusTone(batch.status)} className="shrink-0">
          {batch.status?.replace('_', ' ')}
        </Badge>
      </div>

      {/* Order + date */}
      <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
        <p>
          Order:{' '}
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {batch.order?.orderNumber || '—'}
          </span>
        </p>
        <p>Issued: {dateText(batch.issueDate || batch.createdAt)}</p>
      </div>

      {/* Pieces + Dozens grid */}
      <div className="grid grid-cols-3 gap-1">
        <DozenBadge
          pieces={issuedDz}
          label="Issued"
        />
        <DozenBadge
          pieces={completedDz}
          label="Done ✓"
          colorClass={isComplete ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-200'}
        />
        <DozenBadge
          pieces={pendingPcs}
          label="Pending"
          colorClass={pendingPcs > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'}
        />
      </div>

      {/* Dozens summary row */}
      <div className="rounded-lg bg-teal-50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/40 px-3 py-2 flex items-center justify-between">
        <div className="text-[11px] text-teal-700 dark:text-teal-400 font-medium">
          Completed Dozens
        </div>
        <div className="text-right">
          <span className="font-mono font-bold text-teal-700 dark:text-teal-300 text-sm">
            {toDozens(completedDz)}
          </span>
          <span className="text-[10px] text-teal-500 ml-1">dz</span>
          <p className="text-[10px] text-teal-500 font-mono">
            of {toDozens(issuedDz)} dz issued
          </p>
        </div>
      </div>

      {/* Progress */}
      <div>
        <div className="flex justify-between text-[10px] text-slate-400 mb-1">
          <span>Completion</span>
          <span className="font-mono font-semibold">{percent}%</span>
        </div>
        <ProgressBar percent={percent} status={batch.status} />
      </div>

      {/* Action button */}
      {!isCancelled && (
        <Button
          type="button"
          variant={isComplete ? 'secondary' : 'primary'}
          className="w-full mt-1"
          onClick={() => onUpdate(batch)}
        >
          {isComplete ? (
            <>✓ Complete — Update</>
          ) : (
            <>
              <Scissors size={12} />
              {Number(batch.completedPieces) > 0 ? 'Update Entry' : 'Mark as Stitched'}
            </>
          )}
        </Button>
      )}
    </Card>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function Stitching() {
  const [rows, setRows] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [orders, setOrders] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [settings, setSettings] = useState(null);
  const [open, setOpen] = useState(false);
  const [ret, setRet] = useState(null);
  const [entryOpen, setEntryOpen] = useState(false);
  const [entryBatch, setEntryBatch] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    order: '',
    worker: '',
    issuedPieces: '',
    ratePerDozen: '',
    incompleteDozenRule: '',
    materials: []
  });
  const [returnForm, setReturnForm] = useState({
    completedPieces: '',
    rejectedPieces: '',
    materialReturns: []
  });
  const [entryForm, setEntryForm] = useState({
    completedPieces: '',
    rejectedPieces: '',
    notes: '',
    materialReturns: []
  });

  // ── BUG FIX: useCallback so statusFilter is always current in load() ────────
  const load = useCallback(async (page = 1) => {
    const params = { page };
    if (statusFilter !== 'all') params.status = statusFilter;
    const res = await api.get('/stitching', { params });
    setRows(res.data);
  }, [statusFilter]);

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
    api.get('/orders', { params: { limit: 100 } }).then((r) => setOrders(r.data.items));
    api.get('/workers', { params: { status: 'active', limit: 100 } }).then((r) =>
      setWorkers(r.data.items)
    );
    api.get('/materials', { params: { limit: 100 } }).then((r) => setMaterials(r.data.items));
    api.get('/settings').then((r) => {
      setSettings(r.data);
      setForm((f) => ({ ...f, incompleteDozenRule: r.data.incompleteDozenRule }));
    });
  }, [load]); // load is stable per statusFilter via useCallback

  function openEntry(batch) {
    setEntryBatch(batch);
    setEntryForm({
      completedPieces: Number(batch.completedPieces) > 0 ? String(batch.completedPieces) : '',
      rejectedPieces:  Number(batch.rejectedPieces)  > 0 ? String(batch.rejectedPieces)  : '',
      notes: '',
      materialReturns: (batch.materials || []).map((m) => ({
        id: m._id,
        material: m.material,
        returnedQuantity: m.returnedQuantity ?? 0,
        consumedQuantity: m.consumedQuantity ?? 0,
        damagedQuantity:  m.damagedQuantity  ?? 0
      }))
    });
    setEntryOpen(true);
  }

  // Stats computed from current page items
  const allItems = rows.items;
  const stats = {
    issued:    allItems.filter((b) => b.status === 'issued').length,
    partial:   allItems.filter((b) => b.status === 'partial_return').length,
    completed: allItems.filter((b) => b.status === 'completed').length
  };

  // Sort: pending first, completed last
  const entryItems = [...allItems].sort((a, b) => {
    const ord = { issued: 0, partial_return: 1, completed: 2, cancelled: 3 };
    return (ord[a.status] ?? 9) - (ord[b.status] ?? 9);
  });

  // ── Live dozen math for entry modal ──────────────────────────────────────
  const entryCompleted = Number(entryForm.completedPieces || 0);
  const entryRejected  = Number(entryForm.rejectedPieces  || 0);
  const entryIssued    = entryBatch ? Number(entryBatch.issuedPieces) : 0;
  const entryRemaining = Math.max(0, entryIssued - entryCompleted - entryRejected);
  const entryPercent   = entryIssued ? Math.min(100, Math.round((entryCompleted / entryIssued) * 100)) : 0;
  const isEntryComplete = entryBatch && (entryCompleted + entryRejected) >= entryIssued;

  return (
    <div>
      <PageHeader
        title="Stitching"
        subtitle={`Incomplete-dozen rule: ${settings?.incompleteDozenRule || '—'}. Rates are locked per batch.`}
        actions={<Button onClick={() => setOpen(true)}>Issue work</Button>}
      />
      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* ── Stitching Entry Section ─────────────────────────────────────────── */}
      <div className="mb-8">
        {/* Title + Stats */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Scissors size={16} className="text-teal-600" />
              Stitching Entry Area
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track completion — pieces &amp; dozens — for each batch
            </p>
          </div>

          <div className="flex gap-2 text-xs flex-wrap">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1 font-medium text-slate-600 dark:text-slate-300">
              <Circle size={10} className="text-slate-400" />
              Issued: <strong>{stats.issued}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 px-3 py-1 font-medium text-amber-700 dark:text-amber-400">
              <Clock size={10} />
              Partial: <strong>{stats.partial}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800 px-3 py-1 font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 size={10} />
              Done: <strong>{stats.completed}</strong>
            </span>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1.5 mb-4 flex-wrap">
          {[
            { key: 'all',            label: 'All Batches'  },
            { key: 'issued',         label: '⬜ Issued'    },
            { key: 'partial_return', label: '🕐 Partial'   },
            { key: 'completed',      label: '✅ Completed' },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                statusFilter === key
                  ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Cards grid */}
        {entryItems.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {entryItems.map((batch) => (
              <StitchingEntryCard key={batch._id} batch={batch} onUpdate={openEntry} />
            ))}
          </div>
        ) : (
          <Empty
            title="No stitching batches"
            text="Issue fabric to a worker to create a stitching batch."
          />
        )}
      </div>

      {/* ── All Batches Table ───────────────────────────────────────────────── */}
      <h2 className="mb-3 mt-8 font-semibold text-slate-800 dark:text-slate-100">
        All Batches (Ledger)
      </h2>
      <div className="table-wrap">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left dark:bg-slate-800">
            <tr>
              {['Batch', 'Order', 'Worker', 'Issued', 'Completed', 'Dozens Done', 'Pending', 'Charge', 'Status', ''].map(
                (h) => (
                  <th key={h} className="px-4 py-3 whitespace-nowrap">
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {rows.items.map((b) => {
              const pcs = Number(b.completedPieces || 0);
              const pending = b.pendingPieces ?? (Number(b.issuedPieces) - pcs - Number(b.rejectedPieces || 0));
              return (
                <tr key={b._id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="px-4 py-3 font-mono text-xs">{b.batchNumber}</td>
                  <td className="px-4 py-3">{b.order?.orderNumber}</td>
                  <td className="px-4 py-3">{b.worker?.name}</td>
                  <td className="px-4 py-3 font-mono">{qty(b.issuedPieces)}</td>
                  <td className="px-4 py-3 font-mono text-emerald-600 dark:text-emerald-400">
                    {qty(pcs)}
                  </td>
                  {/* ✅ Dozens done column */}
                  <td className="px-4 py-3">
                    <span className="inline-flex flex-col text-xs">
                      <span className="font-mono font-bold text-teal-700 dark:text-teal-300">
                        {toDozens(pcs)} dz
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {dozenLabel(pcs)}
                      </span>
                    </span>
                  </td>
                  <td
                    className={`px-4 py-3 font-mono ${
                      pending > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400'
                    }`}
                  >
                    {qty(pending)}
                  </td>
                  <td className="px-4 py-3">{money(b.chargeAmount)}</td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(b.status)}>{b.status?.replace('_', ' ')}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button variant="ghost" onClick={() => openEntry(b)}>
                        Entry
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setRet(b);
                          setReturnForm({
                            completedPieces: b.completedPieces,
                            rejectedPieces:  b.rejectedPieces,
                            materialReturns: (b.materials || []).map((m) => ({
                              id: m._id,
                              material: m.material,
                              returnedQuantity: m.returnedQuantity,
                              consumedQuantity: m.consumedQuantity,
                              damagedQuantity:  m.damagedQuantity
                            }))
                          });
                        }}
                      >
                        Return
                      </Button>
                      <Button variant="ghost" onClick={() => openBlob(`/stitching/${b._id}/print`)}>
                        Slip
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.items.length && (
          <Empty title="No batches" text="Issue fabric to a worker against a confirmed order." />
        )}
      </div>
      <Pagination page={rows.page} total={rows.total} limit={rows.limit} onPage={load} />

      {/* ── Issue Work Modal ──────────────────────────────────────────────────── */}
      <Modal open={open} title="Issue stitching work" onClose={() => setOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const worker = workers.find((w) => w._id === form.worker);
              await api.post('/stitching', {
                ...form,
                issuedPieces: Number(form.issuedPieces),
                ratePerDozen:
                  form.ratePerDozen === ''
                    ? worker?.defaultRatePerDozen
                    : Number(form.ratePerDozen),
                materials: form.materials.filter((m) => m.material && m.quantity)
              });
              setOpen(false);
              await load();
            } catch (err) {
              setError(errorMessage(err));
            }
          }}
        >
          <Field label="Order">
            <select required value={form.order} onChange={(e) => setForm({ ...form, order: e.target.value })}>
              <option value="">Select</option>
              {orders.map((o) => (
                <option key={o._id} value={o._id}>
                  {o.orderNumber} — {o.company?.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Worker / unit">
            <select
              required
              value={form.worker}
              onChange={(e) => setForm({ ...form, worker: e.target.value })}
            >
              <option value="">Select worker / unit…</option>
              {workers.map((w) => {
                const skillsStr =
                  w.skills?.length > 0
                    ? ` [${w.skills.join(', ')}]`
                    : w.operation
                    ? ` [${w.operation}]`
                    : '';
                return (
                  <option key={w._id} value={w._id}>
                    {w.name}{skillsStr} (default {money(w.defaultRatePerDozen)})
                  </option>
                );
              })}
            </select>
          </Field>
          <Field label="Issued pieces">
            <input
              required
              type="number"
              min="1"
              value={form.issuedPieces}
              onChange={(e) => setForm({ ...form, issuedPieces: e.target.value })}
            />
          </Field>
          <Field label="Rate per dozen for this batch">
            <input
              value={form.ratePerDozen}
              onChange={(e) => setForm({ ...form, ratePerDozen: e.target.value })}
              placeholder="Leave blank to use worker default"
            />
          </Field>
          <Field label="Incomplete-dozen rule snapshot">
            <select
              value={form.incompleteDozenRule}
              onChange={(e) => setForm({ ...form, incompleteDozenRule: e.target.value })}
            >
              <option value="proportional">proportional — pay leftover pieces</option>
              <option value="whole_dozen_only">whole_dozen_only — pay complete dozens only</option>
              <option value="round_up">round_up — next whole dozen</option>
            </select>
          </Field>
          <p className="text-xs text-slate-500">Material issue (optional)</p>
          {form.materials.map((line, idx) => (
            <div key={idx} className="grid gap-2 md:grid-cols-3">
              <select
                value={line.material}
                onChange={(e) => {
                  const lines = [...form.materials];
                  const mat = materials.find((m) => m._id === e.target.value);
                  lines[idx] = { ...line, material: e.target.value, unit: mat?.unit || 'pieces' };
                  setForm({ ...form, materials: lines });
                }}
              >
                <option value="">Material</option>
                {materials.map((m) => (
                  <option key={m._id} value={m._id}>{m.name}</option>
                ))}
              </select>
              <input
                placeholder="Qty"
                type="number"
                min="0"
                value={line.quantity}
                onChange={(e) => {
                  const lines = [...form.materials];
                  lines[idx] = { ...line, quantity: Number(e.target.value) };
                  setForm({ ...form, materials: lines });
                }}
              />
              <input
                placeholder="Unit"
                value={line.unit || ''}
                onChange={(e) => {
                  const lines = [...form.materials];
                  lines[idx] = { ...line, unit: e.target.value };
                  setForm({ ...form, materials: lines });
                }}
              />
            </div>
          ))}
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              setForm({
                ...form,
                materials: [...form.materials, { material: '', quantity: 0, unit: 'pieces' }]
              })
            }
          >
            Add material
          </Button>
          <Button>Issue batch</Button>
        </form>
      </Modal>

      {/* ── Stitching Entry Modal ─────────────────────────────────────────────── */}
      <Modal
        open={entryOpen}
        title={entryBatch ? `Stitching Entry — ${entryBatch.batchNumber}` : 'Stitching Entry'}
        onClose={() => { setEntryOpen(false); setEntryBatch(null); }}
      >
        {entryBatch && (
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.post(`/stitching/${entryBatch._id}/return`, {
                  completedPieces: entryCompleted,
                  rejectedPieces:  entryRejected,
                  materialReturns: entryForm.materialReturns
                });
                setEntryOpen(false);
                setEntryBatch(null);
                await load();
              } catch (err) {
                setError(errorMessage(err));
              }
            }}
          >
            {/* Batch summary */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3 text-xs space-y-1.5">
              {[
                ['Worker',     entryBatch.worker?.name],
                ['Order',      entryBatch.order?.orderNumber],
                ['Rate/dozen', money(entryBatch.ratePerDozen)],
                ['Rule',       entryBatch.incompleteDozenRule],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{val}</span>
                </div>
              ))}
            </div>

            {/* Status block */}
            <div
              className={`rounded-xl border-2 p-4 transition-all ${
                isEntryComplete
                  ? 'border-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/20'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              {/* Status badge */}
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <Scissors size={14} className="text-teal-600" />
                  Stitching Status
                </p>
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    isEntryComplete
                      ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  {isEntryComplete ? '✅ STITCHING COMPLETE' : '⏳ IN PROGRESS'}
                </span>
              </div>

              {/* Issued reference with dozens */}
              <div className="flex justify-between text-xs text-slate-500 mb-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                <span>Total Issued</span>
                <span className="text-right">
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-200">
                    {qty(entryIssued)} pcs
                  </span>
                  <span className="text-slate-400 ml-2 font-mono">
                    = {toDozens(entryIssued)} dz
                  </span>
                </span>
              </div>

              {/* One-tap complete */}
              <button
                type="button"
                onClick={() =>
                  setEntryForm({
                    ...entryForm,
                    completedPieces: String(entryIssued),
                    rejectedPieces: '0'
                  })
                }
                className={`w-full mb-3 py-2 rounded-lg border text-xs font-bold transition-all ${
                  isEntryComplete && entryRejected === 0
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-teal-950/30 hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-300'
                }`}
              >
                <CheckCircle2 size={12} className="inline mr-1.5" />
                All {qty(entryIssued)} pcs ({toDozens(entryIssued)} dz) stitching complete
              </button>

              {/* Completed + Rejected inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    ✅ Completed Pieces
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={entryIssued}
                    required
                    placeholder="e.g. 480"
                    className="font-mono font-bold text-emerald-600 dark:text-emerald-400"
                    value={entryForm.completedPieces}
                    onChange={(e) =>
                      setEntryForm({ ...entryForm, completedPieces: e.target.value })
                    }
                  />
                  {entryCompleted > 0 && (
                    <p className="text-[10px] text-teal-600 dark:text-teal-400 font-mono mt-0.5">
                      = {dozenLabel(entryCompleted)}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">
                    ❌ Rejected Pieces
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={entryIssued}
                    placeholder="e.g. 20"
                    className="font-mono font-bold text-rose-600 dark:text-rose-400"
                    value={entryForm.rejectedPieces}
                    onChange={(e) =>
                      setEntryForm({ ...entryForm, rejectedPieces: e.target.value })
                    }
                  />
                  {entryRejected > 0 && (
                    <p className="text-[10px] text-rose-500 font-mono mt-0.5">
                      = {dozenLabel(entryRejected)}
                    </p>
                  )}
                </div>
              </div>

              {/* Live dozens summary */}
              <div className="mt-3 rounded-lg bg-teal-50 dark:bg-teal-950/20 border border-teal-100 dark:border-teal-900/30 p-2.5 text-xs space-y-1">
                <div className="flex justify-between font-medium text-teal-800 dark:text-teal-300">
                  <span>✂️ Dozens Completed</span>
                  <span className="font-mono font-bold text-base text-teal-700 dark:text-teal-300">
                    {toDozens(entryCompleted)} dz
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Full dozens</span>
                  <span className="font-mono">{Math.floor(entryCompleted / 12)} dz</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Leftover pieces</span>
                  <span className="font-mono">{entryCompleted % 12} pcs</span>
                </div>
              </div>

              {/* Progress */}
              <div className="mt-3 space-y-1.5">
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Completion</span>
                  <span className="font-mono font-semibold">{entryPercent}%</span>
                </div>
                <ProgressBar
                  percent={entryPercent}
                  status={
                    isEntryComplete
                      ? 'completed'
                      : entryCompleted > 0
                      ? 'partial_return'
                      : 'issued'
                  }
                />
                <div className="flex justify-between text-[11px] text-slate-400 pt-0.5">
                  <span>
                    Remaining:{' '}
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                      {entryRemaining} pcs
                    </span>
                  </span>
                  <span className="font-mono">
                    {entryCompleted + entryRejected} / {entryIssued} returned
                  </span>
                </div>
              </div>
            </div>

            {/* Notes */}
            <Field label="Notes (optional)">
              <input
                placeholder="e.g. Stitching completed on time, no issues"
                value={entryForm.notes}
                onChange={(e) => setEntryForm({ ...entryForm, notes: e.target.value })}
              />
            </Field>

            {/* Material returns */}
            {entryForm.materialReturns.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Material Returns
                </p>
                {entryForm.materialReturns.map((line, idx) => (
                  <Card key={line.id || idx} className="mb-2">
                    <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                      Material line #{idx + 1}
                    </p>
                    {['returnedQuantity', 'consumedQuantity', 'damagedQuantity'].map((field) => (
                      <Field key={field} label={field.replace(/([A-Z])/g, ' $1').trim()}>
                        <input
                          type="number"
                          min="0"
                          value={line[field]}
                          onChange={(e) => {
                            const materialReturns = [...entryForm.materialReturns];
                            materialReturns[idx] = { ...line, [field]: Number(e.target.value) };
                            setEntryForm({ ...entryForm, materialReturns });
                          }}
                        />
                      </Field>
                    ))}
                  </Card>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="secondary"
                onClick={() => { setEntryOpen(false); setEntryBatch(null); }}
              >
                Cancel
              </Button>
              <Button type="submit">
                {isEntryComplete ? '✅ Save — Stitching Complete' : 'Save Entry'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* ── Return Modal (Full Detail) ─────────────────────────────────────────── */}
      <Modal
        open={Boolean(ret)}
        title={`Return ${ret?.batchNumber || ''}`}
        onClose={() => setRet(null)}
      >
        {ret && (
          <form
            className="space-y-3"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.post(`/stitching/${ret._id}/return`, {
                  completedPieces: Number(returnForm.completedPieces || 0),
                  rejectedPieces:  Number(returnForm.rejectedPieces  || 0),
                  materialReturns: returnForm.materialReturns
                });
                setRet(null);
                await load();
              } catch (err) {
                setError(errorMessage(err));
              }
            }}
          >
            <p className="text-sm text-slate-500">
              Applied rule: {ret.incompleteDozenRule}. Rate: {money(ret.ratePerDozen)} / dozen.
            </p>
            <Field label="Completed pieces">
              <input
                type="number"
                min="0"
                value={returnForm.completedPieces}
                onChange={(e) => setReturnForm({ ...returnForm, completedPieces: e.target.value })}
              />
            </Field>
            <Field label="Rejected pieces">
              <input
                type="number"
                min="0"
                value={returnForm.rejectedPieces}
                onChange={(e) => setReturnForm({ ...returnForm, rejectedPieces: e.target.value })}
              />
            </Field>
            {returnForm.materialReturns.map((line, idx) => (
              <Card key={line.id || idx}>
                <p className="mb-2 text-xs">Material line</p>
                {['returnedQuantity', 'consumedQuantity', 'damagedQuantity'].map((field) => (
                  <Field key={field} label={field}>
                    <input
                      type="number"
                      min="0"
                      value={line[field]}
                      onChange={(e) => {
                        const materialReturns = [...returnForm.materialReturns];
                        materialReturns[idx] = { ...line, [field]: Number(e.target.value) };
                        setReturnForm({ ...returnForm, materialReturns });
                      }}
                    />
                  </Field>
                ))}
              </Card>
            ))}
            <Button>Save return and calculate charge</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
