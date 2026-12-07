import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, CheckCircle2, Printer, Trash2 } from 'lucide-react';
import api, { openBlob } from '../api';
import { Badge, Button, Confirm, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination, statusTone } from '../components/UI';
import { errorMessage, dateText, qty } from '../lib/format';
import { useTranslation } from '../context';

export default function Receipts() {
  const { t, language } = useTranslation();
  const [rows, setRows] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [orders, setOrders] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  const [form, setForm] = useState({
    order: '',
    receiptDate: new Date().toISOString().slice(0, 10),
    source: "Client's Cutting Mill",
    challanNumber: '',
    notes: '',
    items: [
      {
        material: '',
        colour: '',
        description: '',
        unit: 'bundles',
        bundles: '10',
        piecesPerBundle: '50',
        totalPieces: '500',
        quantityUnknown: false
      }
    ]
  });

  async function load(page = 1) {
    setLoading(true);
    try {
      const res = await api.get('/receipts', { params: { page } });
      setRows(res.data);
      const [ordRes, matRes] = await Promise.all([
        api.get('/orders', { params: { limit: 100 } }),
        api.get('/materials', { params: { status: 'active', limit: 100 } })
      ]);
      setOrders(ordRes.data.items || []);
      setMaterials(matRes.data.items || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(1);
  }, []);

  async function save(e) {
    e.preventDefault();
    try {
      await api.post('/receipts', {
        ...form,
        items: form.items.map((item) => {
          const bundles = Number(item.bundles || 0);
          const ppb = Number(item.piecesPerBundle || 0);
          const calcPieces = ppb > 0 ? bundles * ppb : Number(item.totalPieces || 0);
          return {
            ...item,
            bundles,
            piecesPerBundle: ppb > 0 ? ppb : null,
            totalPieces: calcPieces,
            quantity: bundles > 0 ? bundles : calcPieces
          };
        })
      });
      setOpen(false);
      await load(1);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function confirmReceipt() {
    if (!confirmId) return;
    try {
      await api.post(`/receipts/${confirmId}/confirm`);
      setConfirmId(null);
      await load(rows.page);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const addItem = () => {
    const last = form.items[form.items.length - 1];
    setForm({
      ...form,
      items: [
        ...form.items,
        {
          material: last?.material || materials[0]?._id || '',
          colour: '',
          description: '',
          unit: 'bundles',
          bundles: '10',
          piecesPerBundle: last?.piecesPerBundle || '50',
          totalPieces: '500',
          quantityUnknown: false
        }
      ]
    });
  };

  const removeItem = (idx) => {
    if (form.items.length <= 1) return;
    setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goods Receipt Notes (Inward GRN)"
        subtitle="Record already-cut fabric bundles and trims received from client cutting sections. Physical stock updates upon confirmation."
        breadcrumbs={[
          { label: 'Control Tower', link: '/dashboard' },
          { label: 'Inward GRN' }
        ]}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus size={14} />
            <span>Record Inward Goods Receipt</span>
          </Button>
        }
      />

      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* Receipts Table with Explicit Units */}
      <div className="table-wrap">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th>Receipt Code</th>
              <th>Challan No.</th>
              <th>Client Enterprise</th>
              <th>Target Order</th>
              <th>Received Volume</th>
              <th>Cutting Mill Source</th>
              <th>Date</th>
              <th>Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-400">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                  <p className="mt-2 text-xs">Loading material goods receipts…</p>
                </td>
              </tr>
            ) : rows.items.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center">
                  <Empty title="No receipts recorded yet" text="Create an inward GRN when pre-cut fabric bundles arrive from the client's mill." />
                </td>
              </tr>
            ) : (
              rows.items.map((r) => {
                const totalBundles = (r.items || []).reduce((s, it) => s + (Number(it.bundles) || 0), 0);
                const totalPieces = (r.items || []).reduce(
                  (s, it) => s + (Number(it.totalPieces) || (Number(it.bundles) || 0) * (Number(it.piecesPerBundle) || 1)),
                  0
                );
                const dozens = (totalPieces / 12).toFixed(1);

                return (
                  <tr key={r._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-teal-600 dark:text-teal-400">
                      {r.receiptNumber}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                      {r.challanNumber || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      <Link to={`/companies/${r.company?._id}`} className="hover:underline hover:text-teal-500">
                        {r.company?.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      <Link to={`/orders/${r.order?._id}`} className="text-teal-600 hover:underline">
                        {r.order?.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono font-bold text-slate-900 dark:text-white">
                      {totalBundles > 0 ? `${totalBundles} bundles` : ''}{' '}
                      <span className="text-teal-600 dark:text-teal-400">({dozens} doz / {totalPieces.toLocaleString()} pcs)</span>
                      {r.items && r.items.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1 font-normal font-sans text-[10px]">
                          {r.items.map((it, i) => (
                            <span key={i} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                              <span className="font-semibold">{it.material?.name || 'Item'}</span>
                              {it.colour && <span className="text-teal-600 dark:text-teal-400 font-bold">[{it.colour}]</span>}
                              <span>{it.bundles ? `${it.bundles}b × ${it.piecesPerBundle || '?'} = ` : ''}{it.totalPieces || it.quantity || 0} pcs</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {r.source || 'Client Cutting Unit'}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-500">
                      {dateText(r.receiptDate)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <Button
                          variant="secondary"
                          onClick={() => openBlob(`/receipts/${r._id}/print`)}
                          className="!py-1 !px-2.5 !text-[11px]"
                          title="Print Inward Goods Receipt Note (GRN PDF)"
                        >
                          <Printer size={11} />
                          <span>Print</span>
                        </Button>

                        {r.status === 'draft' ? (
                          <Button
                            variant="primary"
                            onClick={() => setConfirmId(r._id)}
                            className="!py-1 !px-2.5 !text-[11px]"
                          >
                            <span>Confirm into Stock</span>
                            <CheckCircle2 size={11} />
                          </Button>
                        ) : (
                          <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 ml-1">
                            <CheckCircle2 size={12} /> Confirmed
                          </span>
                        )}

                        <Button
                          variant="danger"
                          className="!py-1 !px-2 !text-[11px]"
                          title="Delete Goods Receipt"
                          onClick={async () => {
                            if (window.confirm(`Delete receipt ${r.receiptNumber}?`)) {
                              try {
                                await api.delete(`/receipts/${r._id}`);
                                await load();
                              } catch (err) {
                                setError(errorMessage(err));
                              }
                            }
                          }}
                        >
                          <Trash2 size={11} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={rows.page} total={rows.total} limit={rows.limit} onPage={load} />

      {/* Modal with Bundle, Pieces Per Bundle & Dozen Calculations */}
      <Modal open={open} title="Record Material Inward Goods Receipt (GRN)" onClose={() => setOpen(false)}>
        <form className="space-y-4 text-xs" onSubmit={save}>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-3">
              <Field label="Target Production Order" required>
                <select
                  required
                  value={form.order}
                  onChange={(e) => setForm({ ...form, order: e.target.value })}
                >
                  <option value="">Select linked order…</option>
                  {orders.map((o) => (
                    <option key={o._id} value={o._id}>
                      {o.orderNumber} — {o.company?.name} ({o.product})
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field label="Receipt Date" required>
              <input
                type="date"
                required
                value={form.receiptDate}
                onChange={(e) => setForm({ ...form, receiptDate: e.target.value })}
              />
            </Field>

            <Field label="Client Challan Number" required>
              <input
                required
                placeholder="e.g. CHN-2026-904"
                value={form.challanNumber}
                onChange={(e) => setForm({ ...form, challanNumber: e.target.value })}
              />
            </Field>

            <Field label="Cutting Mill / Source Location">
              <input
                placeholder="e.g. Client Mill #3, Rayapuram"
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
              />
            </Field>
          </div>

          {/* Material Items List */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-900/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase tracking-wider text-[11px] text-slate-700 dark:text-slate-300">
                Inward Material Bundles & Pieces
              </span>
              <Button type="button" variant="secondary" onClick={addItem} className="!py-1 !px-2 !text-[11px]">
                + Add Material Item
              </Button>
            </div>

            {form.items.map((item, idx) => {
              const b = Number(item.bundles) || 0;
              const ppb = Number(item.piecesPerBundle) || 0;
              const tot = ppb > 0 ? b * ppb : Number(item.totalPieces) || 0;
              const doz = (tot / 12).toFixed(1);

              return (
                <div key={idx} className="grid gap-2 sm:grid-cols-6 p-3 rounded-lg bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 items-end">
                  <div className="sm:col-span-2">
                    <label className="text-[10px] text-slate-400">Material Type</label>
                    <select
                      required
                      value={item.material}
                      onChange={(e) => {
                        const items = [...form.items];
                        items[idx].material = e.target.value;
                        setForm({ ...form, items });
                      }}
                      className="!py-1 !text-xs"
                    >
                      <option value="">Select raw material…</option>
                      {materials.map((m) => (
                        <option key={m._id} value={m._id}>
                          {m.name} ({m.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400">Color / Shade</label>
                    <input
                      type="text"
                      placeholder="e.g. Navy, Black, Grey"
                      value={item.colour || ''}
                      onChange={(e) => {
                        const items = [...form.items];
                        items[idx].colour = e.target.value;
                        setForm({ ...form, items });
                      }}
                      className="!py-1 !text-xs font-semibold"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400">Bundles</label>
                    <input
                      type="number"
                      min="1"
                      value={item.bundles}
                      onChange={(e) => {
                        const items = [...form.items];
                        items[idx].bundles = e.target.value;
                        setForm({ ...form, items });
                      }}
                      placeholder="10"
                      className="!py-1 !text-xs font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400">Pieces / Bundle</label>
                    <input
                      type="number"
                      min="1"
                      value={item.piecesPerBundle}
                      onChange={(e) => {
                        const items = [...form.items];
                        items[idx].piecesPerBundle = e.target.value;
                        setForm({ ...form, items });
                      }}
                      placeholder="50"
                      className="!py-1 !text-xs font-mono font-bold"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="leading-tight">
                      <span className="text-[10px] text-slate-400 block">Total Vol:</span>
                      <strong className="text-teal-600 font-mono text-xs">{tot.toLocaleString()} pcs</strong>
                      <span className="text-[9px] text-slate-400 font-mono block">({doz} doz)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      disabled={form.items.length <= 1}
                      className="p-1 text-rose-500 hover:text-rose-700 disabled:opacity-30 disabled:pointer-events-none"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <Field label="Inward Inspection Notes">
            <input
              placeholder="e.g. Cut bundles received in sealed plastic bags. Thread count verified."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </Field>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Inward GRN (Draft)</Button>
          </div>
        </form>
      </Modal>

      <Confirm
        open={Boolean(confirmId)}
        title="Confirm Goods Receipt into Active Stock?"
        text="Confirming this GRN will atomically increment on-hand physical stock for all listed materials and log inventory transactions."
        onConfirm={confirmReceipt}
        onClose={() => setConfirmId(null)}
      />
    </div>
  );
}
