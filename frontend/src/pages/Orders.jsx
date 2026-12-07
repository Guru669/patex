import { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Plus, Search, ClipboardList, Calendar, Building2, AlertTriangle, ArrowRight, CheckCircle2, Trash2 } from 'lucide-react';
import api from '../api';
import { Badge, Button, Card, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination, statusTone } from '../components/UI';
import { errorMessage, money, qty, STATUSES } from '../lib/format';
import { useTranslation } from '../context';

const emptyLine = { style: 'Boxer Cut', size: 'L (90cm)', colour: 'Navy', pieces: '600', rate: '85' };

export default function Orders() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { t, language } = useTranslation();

  const [rows, setRows] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [companies, setCompanies] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [filters, setFilters] = useState({ q: '', company: params.get('company') || '', status: '' });
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    company: params.get('company') || '',
    product: "Men's Premium Rib Trunks",
    orderDate: new Date().toISOString().slice(0, 10),
    expectedDeliveryDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    commercialTerms: 'Net 15 Days',
    specialInstructions: 'Standard wholesale carton packing in 10-dozen units.',
    status: 'Confirmed',
    lines: [{ ...emptyLine }]
  });
  const [companySearch, setCompanySearch] = useState('');

  async function load(page = 1) {
    setLoading(true);
    try {
      const res = await api.get('/orders', { params: { ...filters, page } });
      setRows(res.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function loadMetadata() {
    try {
      const [compRes, matRes] = await Promise.all([
        api.get('/companies', { params: { status: 'active', limit: 100 } }),
        api.get('/materials', { params: { status: 'active' } })
      ]);
      setCompanies(compRes.data.items || []);
      setMaterials(matRes.data.items || []);
    } catch (e) {}
  }

  useEffect(() => {
    load(1);
    loadMetadata();
  }, []);

  async function save(e) {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        lines: form.lines.map((l) => ({
          ...l,
          pieces: Number(l.pieces || 0),
          dozens: Number((Number(l.pieces || 0) / 12).toFixed(2)),
          rate: Number(l.rate || 0)
        }))
      };
      const res = await api.post('/orders', payload);
      setOpen(false);
      await load(1);
      navigate(`/orders/${res.data._id}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const addLine = () => {
    setForm({ ...form, lines: [...form.lines, { ...emptyLine }] });
  };

  const removeLine = (idx) => {
    if (form.lines.length <= 1) return;
    setForm({ ...form, lines: form.lines.filter((_, i) => i !== idx) });
  };

  const totalPiecesInForm = form.lines.reduce((s, l) => s + (Number(l.pieces) || 0), 0);
  const totalDozensInForm = (totalPiecesInForm / 12).toFixed(1);
  const totalValueInForm = form.lines.reduce((s, l) => s + (Number(l.pieces) || 0) * (Number(l.rate) || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wholesale Production Orders"
        subtitle="Manage master men's trunks orders with explicit dozen conversions, available stock checks, and delivery tracking."
        breadcrumbs={[
          { label: 'Control Tower', link: '/dashboard' },
          { label: 'Production Orders' }
        ]}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus size={14} />
            <span>Create Production Order</span>
          </Button>
        }
      />

      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* Search & Filter Bar */}
      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Search Order</label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              placeholder="Search by order number or product…"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              className="!pl-9"
            />
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Client Enterprise</label>
          <select value={filters.company} onChange={(e) => setFilters({ ...filters, company: e.target.value })}>
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>
                {c.companyCode} — {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Manufacturing Stage</label>
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All Stages</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2">
          <Button onClick={() => load(1)} className="w-full !py-2">
            Filter Orders
          </Button>
          {(filters.q || filters.company || filters.status) && (
            <Button
              variant="secondary"
              onClick={() => {
                setFilters({ q: '', company: '', status: '' });
                api.get('/orders', { params: { page: 1 } }).then((r) => setRows(r.data));
              }}
              className="!py-2"
            >
              Reset
            </Button>
          )}
        </div>
      </Card>

      {/* Orders Table with Explicit Units */}
      <div className="table-wrap">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th>Order Number</th>
              <th>Client Enterprise</th>
              <th>Product Garment</th>
              <th>Ordered Volume</th>
              <th>Stage / Status</th>
              <th>Fulfilled / Pending</th>
              <th>Delivery Date</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-400">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                  <p className="mt-2 text-xs">Loading production orders…</p>
                </td>
              </tr>
            ) : rows.items.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center">
                  <Empty title="No production orders found" text="Issue an order against an enterprise client to start stitching." />
                </td>
              </tr>
            ) : (
              rows.items.map((o) => {
                const orderedPcs = o.summary?.orderedPieces || o.quantities?.orderedPieces || 0;
                const dispatchedPcs = o.summary?.dispatchedPieces || o.quantities?.dispatchedPieces || 0;
                const pendingPcs = Math.max(0, orderedPcs - dispatchedPcs);
                const orderedDoz = (orderedPcs / 12).toFixed(1);
                const pendingDoz = (pendingPcs / 12).toFixed(1);

                const isOverdue =
                  o.expectedDeliveryDate &&
                  new Date(o.expectedDeliveryDate) < new Date() &&
                  !['Completed', 'Cancelled'].includes(o.status);

                return (
                  <tr key={o._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-teal-600 dark:text-teal-400">
                      {o.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      <Link to={`/companies/${o.company?._id}`} className="hover:underline hover:text-teal-500">
                        {o.company?.name}
                      </Link>
                      <span className="block text-[10px] text-slate-400 font-mono">{o.company?.city}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300 font-medium">
                      {o.product}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      <span className="font-bold text-slate-900 dark:text-white">{orderedDoz} dozens</span>
                      <span className="block text-[10px] text-slate-400">({orderedPcs.toLocaleString()} pcs)</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      <span className={pendingPcs > 0 ? 'text-amber-500 font-bold' : 'text-emerald-500 font-bold'}>
                        Pending: {pendingDoz} dozens
                      </span>
                      <span className="block text-[10px] text-slate-400">({dispatchedPcs} pcs dispatched)</span>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono">
                      {o.expectedDeliveryDate ? (
                        <div>
                          <span className={isOverdue ? 'text-rose-500 font-bold' : 'text-slate-600 dark:text-slate-300'}>
                            {new Date(o.expectedDeliveryDate).toLocaleDateString('en-GB')}
                          </span>
                          {isOverdue && (
                            <span className="block text-[9px] font-black text-rose-500 uppercase tracking-wider">
                              OVERDUE
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">Unspecified</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right flex items-center justify-end gap-1.5">
                      <Button
                        variant="secondary"
                        onClick={() => navigate(`/orders/${o._id}`)}
                        className="!py-1 !px-2.5 !text-[11px]"
                      >
                        <span>Manage</span>
                        <ArrowRight size={11} />
                      </Button>
                      <Button
                        variant="danger"
                        className="!py-1 !px-2 !text-[11px]"
                        onClick={async () => {
                          if (window.confirm(`Delete order ${o.orderNumber}?`)) {
                            try {
                              await api.delete(`/orders/${o._id}`);
                              await load();
                            } catch (err) {
                              setError(errorMessage(err));
                            }
                          }
                        }}
                      >
                        <Trash2 size={11} />
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={rows.page} total={rows.total} limit={rows.limit} onPage={load} />

      {/* Production Order Creation Modal with Explicit Unit Calculations */}
      <Modal open={open} title="Create Wholesale Production Order" onClose={() => setOpen(false)}>
        <form className="space-y-4 text-xs" onSubmit={save}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Client Enterprise" required>
              <select
                required
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
              >
                <option value="">Select client enterprise…</option>
                {companies.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.companyCode} — {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Garment Product Line" required>
              <input
                required
                value={form.product}
                onChange={(e) => setForm({ ...form, product: e.target.value })}
                placeholder="e.g. Men's Premium Rib Trunks (Boxer Cut)"
              />
            </Field>

            <Field label="Order Booking Date" required>
              <input
                type="date"
                required
                value={form.orderDate}
                onChange={(e) => setForm({ ...form, orderDate: e.target.value })}
              />
            </Field>

            <Field label="Target Delivery Commitment Date">
              <input
                type="date"
                value={form.expectedDeliveryDate}
                onChange={(e) => setForm({ ...form, expectedDeliveryDate: e.target.value })}
              />
            </Field>
          </div>

          {/* Line Items Breakdown with Live Dozen & Value Calculations */}
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 p-3 bg-slate-50/50 dark:bg-slate-900/40">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold uppercase tracking-wider text-[11px] text-slate-700 dark:text-slate-300">
                Size & Style Line Breakdown
              </span>
              <Button type="button" variant="secondary" onClick={addLine} className="!py-1 !px-2 !text-[11px]">
                + Add Line Item
              </Button>
            </div>

            <div className="space-y-2">
              {form.lines.map((line, idx) => {
                const lineDozens = ((Number(line.pieces) || 0) / 12).toFixed(1);
                const lineTotal = (Number(line.pieces) || 0) * (Number(line.rate) || 0);

                return (
                  <div key={idx} className="grid gap-2 sm:grid-cols-6 items-end p-2.5 rounded-lg bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800">
                    <div>
                      <label className="text-[10px] text-slate-400">Style</label>
                      <input
                        value={line.style}
                        onChange={(e) => {
                          const updated = [...form.lines];
                          updated[idx].style = e.target.value;
                          setForm({ ...form, lines: updated });
                        }}
                        placeholder="e.g. Boxer Cut"
                        className="!py-1 !text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Size</label>
                      <input
                        value={line.size}
                        onChange={(e) => {
                          const updated = [...form.lines];
                          updated[idx].size = e.target.value;
                          setForm({ ...form, lines: updated });
                        }}
                        placeholder="e.g. L (90cm)"
                        className="!py-1 !text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Colour</label>
                      <input
                        value={line.colour}
                        onChange={(e) => {
                          const updated = [...form.lines];
                          updated[idx].colour = e.target.value;
                          setForm({ ...form, lines: updated });
                        }}
                        placeholder="e.g. Navy"
                        className="!py-1 !text-xs"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Pieces (Pcs)</label>
                      <input
                        type="number"
                        min="1"
                        value={line.pieces}
                        onChange={(e) => {
                          const updated = [...form.lines];
                          updated[idx].pieces = e.target.value;
                          setForm({ ...form, lines: updated });
                        }}
                        placeholder="600"
                        className="!py-1 !text-xs font-mono font-bold"
                      />
                      <span className="text-[9px] text-teal-600 font-mono">= {lineDozens} doz</span>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Rate / Pc (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={line.rate}
                        onChange={(e) => {
                          const updated = [...form.lines];
                          updated[idx].rate = e.target.value;
                          setForm({ ...form, lines: updated });
                        }}
                        placeholder="85"
                        className="!py-1 !text-xs font-mono font-bold"
                      />
                      <span className="text-[9px] text-slate-400 font-mono">₹{lineTotal.toLocaleString('en-IN')}</span>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => removeLine(idx)}
                        disabled={form.lines.length <= 1}
                        className="w-full py-1 text-xs text-rose-500 hover:text-rose-700 disabled:opacity-30 disabled:pointer-events-none font-bold"
                      >
                        ✕ Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Total Order Summary Banner */}
            <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-teal-500/10 border border-teal-500/20 text-xs">
              <span className="font-extrabold text-teal-800 dark:text-teal-300">
                Order Commitment Totals:
              </span>
              <div className="flex items-center gap-4 font-mono font-bold text-slate-900 dark:text-white">
                <span>{totalPiecesInForm.toLocaleString()} Pieces</span>
                <span className="text-teal-600 dark:text-teal-400">({totalDozensInForm} Dozens)</span>
                <span className="text-emerald-600">Total: ₹{totalValueInForm.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Commercial Payment Terms">
              <input
                value={form.commercialTerms}
                onChange={(e) => setForm({ ...form, commercialTerms: e.target.value })}
                placeholder="e.g. Net 15 Days, 50% Advance"
              />
            </Field>
            <Field label="Special Stitching / Packing Instructions">
              <input
                value={form.specialInstructions}
                onChange={(e) => setForm({ ...form, specialInstructions: e.target.value })}
                placeholder="e.g. 10 dozen per carton, barcode stickers"
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Confirm & Book Order</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
