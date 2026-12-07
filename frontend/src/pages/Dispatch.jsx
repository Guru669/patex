import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Truck, Plus, Printer, Search, Calendar, Package, CheckCircle2, AlertTriangle, ArrowRight, Share2, MessageSquare, Copy, Check, Send } from 'lucide-react';
import api, { openBlob } from '../api';
import { Badge, Button, Card, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination } from '../components/UI';
import { errorMessage, dateText, money, qty } from '../lib/format';
import { useTranslation } from '../context';

export default function DispatchPage() {
  const { t, language } = useTranslation();
  const [rows, setRows] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [orders, setOrders] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  // WhatsApp / SMS Share state
  const [shareDispatch, setShareDispatch] = useState(null);
  const [sharePhone, setSharePhone] = useState('');
  const [shareMessage, setShareMessage] = useState('');
  const [shareCopied, setShareCopied] = useState(false);

  const [form, setForm] = useState({
    order: '',
    dispatchDate: new Date().toISOString().slice(0, 10),
    pieces: '',
    packages: '',
    challanNumber: '',
    transport: 'VRL Logistics',
    vehicle: '',
    recipient: '',
    notes: ''
  });

  async function load(page = 1) {
    setLoading(true);
    try {
      const res = await api.get('/dispatches', { params: { page } });
      setRows(res.data);
      const ordRes = await api.get('/orders', { params: { limit: 100 } });
      setOrders(ordRes.data.items || []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(1);
  }, []);

  const handleOrderChange = (orderId) => {
    const found = orders.find((o) => o._id === orderId);
    setSelectedOrder(found || null);
    setForm((prev) => ({
      ...prev,
      order: orderId,
      challanNumber: `DC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      pieces: found?.summary?.readyToDispatch ? String(found.summary.readyToDispatch) : ''
    }));
  };

  async function save(e) {
    e.preventDefault();
    try {
      await api.post('/dispatches', {
        ...form,
        pieces: Number(form.pieces),
        packages: Number(form.packages || 0)
      });
      setOpen(false);
      setForm({
        order: '',
        dispatchDate: new Date().toISOString().slice(0, 10),
        pieces: '',
        packages: '',
        challanNumber: '',
        transport: 'VRL Logistics',
        vehicle: '',
        recipient: '',
        notes: ''
      });
      setSelectedOrder(null);
      await load(1);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function handleOpenShare(d) {
    const pieces = d.pieces || 0;
    const dozens = d.dozens || (pieces / 12).toFixed(1);
    const dateFormatted = new Date(d.dispatchDate).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });

    const rawPhone = d.company?.phone || '';
    const digitsOnly = rawPhone.replace(/[^0-9]/g, '');
    const formattedPhone = digitsOnly.length === 10 ? `91${digitsOnly}` : digitsOnly;

    const challanUrl = `${window.location.origin}/api/dispatches/${d._id}/challan`;

    const msg = [
      `*PATEX GARMENTS - OUTBOUND DISPATCH NOTICE*`,
      `----------------------------------------`,
      `*Client:* ${d.company?.name || 'Valued Client'}`,
      `*Challan No:* ${d.challanNumber || d.dispatchNumber}`,
      `*Order No:* ${d.order?.orderNumber || '-'}`,
      `*Date:* ${dateFormatted}`,
      ``,
      `*Dispatched Quantity:* ${dozens} Dozens (${pieces.toLocaleString()} Pcs)`,
      `*Total Cartons:* ${d.packages || 0} carton(s)`,
      `*Transport:* ${d.transport || 'Direct Handover'}`,
      d.vehicle ? `*Vehicle Reg No:* ${d.vehicle}` : null,
      d.recipient ? `*Handed over to:* ${d.recipient}` : null,
      d.notes ? `*Dispatch Notes:* ${d.notes}` : null,
      ``,
      `*Download Delivery Challan PDF:*`,
      `${challanUrl}`,
      ``,
      `Your goods have been dispatched from our manufacturing unit.`,
      `----------------------------------------`,
      `PATEX Garments Manufacturing System`
    ].filter(Boolean).join('\n');

    setShareDispatch(d);
    setSharePhone(formattedPhone);
    setShareMessage(msg);
    setShareCopied(false);
  }

  function sendWhatsApp() {
    const cleanPhone = sharePhone.replace(/[^0-9]/g, '');
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(shareMessage)}`
      : `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
    window.open(url, '_blank');
  }

  function sendSMS() {
    const cleanPhone = sharePhone.replace(/[^0-9]/g, '');
    const url = `sms:${cleanPhone}?body=${encodeURIComponent(shareMessage)}`;
    window.open(url, '_blank');
  }

  async function copyShareText() {
    try {
      await navigator.clipboard.writeText(shareMessage);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2500);
    } catch (err) {
      console.error('Failed to copy', err);
    }
  }

  const requestedPcs = selectedOrder?.summary?.orderedPieces || selectedOrder?.quantities?.orderedPieces || 0;
  const previouslySuppliedPcs = selectedOrder?.summary?.dispatchedPieces || selectedOrder?.quantities?.dispatchedPieces || 0;
  const dispatchingPcs = Number(form.pieces) || 0;
  const remainingPcs = Math.max(0, requestedPcs - (previouslySuppliedPcs + dispatchingPcs));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Outbound Dispatches & Delivery Challans"
        subtitle="Record finished cartons leaving the manufacturing facility with live balance reconciliation and instant WhatsApp delivery challans."
        breadcrumbs={[
          { label: 'Control Tower', link: '/dashboard' },
          { label: 'Outbound Dispatches' }
        ]}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus size={14} />
            <span>Generate Outbound Dispatch</span>
          </Button>
        }
      />

      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* Dispatches Table with Explicit Units */}
      <div className="table-wrap">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th>Dispatch Code</th>
              <th>Challan No.</th>
              <th>Client Enterprise</th>
              <th>Linked Order</th>
              <th>Quantity Dispatched</th>
              <th>Cartons / Boxes</th>
              <th>Transport & Vehicle</th>
              <th>Date</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-slate-400">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                  <p className="mt-2 text-xs">Loading dispatch records…</p>
                </td>
              </tr>
            ) : rows.items.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center">
                  <Empty title="No dispatches recorded yet" text="Create a dispatch when packed innerwear cartons leave the factory." />
                </td>
              </tr>
            ) : (
              rows.items.map((d) => {
                const pieces = d.pieces || 0;
                const dozens = d.dozens || (pieces / 12).toFixed(1);
                const cartons = d.packages || 0;

                return (
                  <tr key={d._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-teal-600 dark:text-teal-400">
                      {d.dispatchNumber}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                      {d.challanNumber || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      <Link to={`/companies/${d.company?._id}`} className="hover:underline hover:text-teal-500">
                        {d.company?.name}
                      </Link>
                      {d.company?.phone && (
                        <span className="block text-[10px] text-slate-400 font-mono font-normal">
                          {d.company.phone}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      <Link to={`/orders/${d.order?._id}`} className="text-teal-600 hover:underline">
                        {d.order?.orderNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono font-bold text-slate-900 dark:text-white">
                      {dozens} dozens <span className="text-[11px] font-normal text-slate-400">({pieces.toLocaleString()} pcs)</span>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-teal-600 font-bold">
                      {cartons} carton{cartons !== 1 ? 's' : ''}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-medium">{d.transport || 'Direct Handover'}</p>
                      {d.vehicle && <p className="text-[10px] text-slate-400 font-mono">{d.vehicle}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 font-mono">
                      {dateText(d.dispatchDate)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <Button
                          variant="secondary"
                          onClick={() => handleOpenShare(d)}
                          className="!py-1 !px-2.5 !text-[11px] !bg-emerald-50 hover:!bg-emerald-100 !text-emerald-700 !border-emerald-300 dark:!bg-emerald-950/40 dark:!text-emerald-300 dark:!border-emerald-800"
                          title="Share Delivery Challan via WhatsApp or SMS"
                        >
                          <MessageSquare size={12} className="text-emerald-600 dark:text-emerald-400" />
                          <span>WhatsApp</span>
                        </Button>

                        <Button
                          variant="secondary"
                          onClick={() => openBlob(`/dispatches/${d._id}/challan`)}
                          className="!py-1 !px-2.5 !text-[11px]"
                          title="Print Delivery Challan (PDF)"
                        >
                          <Printer size={11} />
                          <span>Print</span>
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

      {/* Modal: WhatsApp & SMS Challan Share */}
      <Modal
        open={Boolean(shareDispatch)}
        title={`Send Delivery Challan — ${shareDispatch?.challanNumber || shareDispatch?.dispatchNumber || ''}`}
        onClose={() => setShareDispatch(null)}
      >
        {shareDispatch && (
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2.5">
              <MessageSquare size={18} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emerald-900 dark:text-emerald-200">
                  Notify Client Enterprise via WhatsApp / SMS
                </p>
                <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                  Pre-fills a professional dispatch notification with goods quantity, transport details, and direct challan access link.
                </p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Client Enterprise">
                <input
                  disabled
                  value={`${shareDispatch.company?.name || 'Client'} (${shareDispatch.company?.companyCode || ''})`}
                  className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-not-allowed"
                />
              </Field>

              <Field label="Recipient WhatsApp / Mobile Number (with country code)" required>
                <input
                  required
                  value={sharePhone}
                  onChange={(e) => setSharePhone(e.target.value)}
                  placeholder="e.g. 919842100000"
                  className="font-mono font-bold"
                />
              </Field>
            </div>

            <Field label="Formatted WhatsApp / SMS Notification Message (Editable)">
              <textarea
                rows={9}
                value={shareMessage}
                onChange={(e) => setShareMessage(e.target.value)}
                className="font-mono text-[11px] leading-relaxed"
              />
            </Field>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={copyShareText}
                  className="!py-1.5 !px-3"
                >
                  {shareCopied ? (
                    <>
                      <Check size={13} className="text-emerald-500" />
                      <span className="text-emerald-600 font-bold">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} />
                      <span>Copy Text</span>
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  type="button"
                  onClick={() => openBlob(`/dispatches/${shareDispatch._id}/challan`)}
                  className="!py-1.5 !px-3"
                >
                  <Printer size={13} />
                  <span>View PDF</span>
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  type="button"
                  onClick={sendSMS}
                  className="!py-1.5 !px-3"
                  title="Open Default SMS App"
                >
                  <Send size={13} />
                  <span>Send via SMS</span>
                </Button>

                <button
                  type="button"
                  onClick={sendWhatsApp}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 shadow-sm transition-all active:scale-[0.98]"
                >
                  <MessageSquare size={14} />
                  <span>Open in WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal with Mandatory 4-Way Reconciliation Display */}
      <Modal open={open} title="Generate Outbound Delivery Challan & Dispatch" onClose={() => setOpen(false)}>
        <form className="space-y-4 text-xs" onSubmit={save}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Target Production Order" required>
                <select
                  required
                  value={form.order}
                  onChange={(e) => handleOrderChange(e.target.value)}
                >
                  <option value="">Select order with ready stock…</option>
                  {orders
                    .filter((o) => !['Completed', 'Cancelled'].includes(o.status))
                    .map((o) => (
                      <option key={o._id} value={o._id}>
                        {o.orderNumber} — {o.company?.name} (Ready: {o.summary?.readyToDispatch || 0} pcs / {((o.summary?.readyToDispatch || 0) / 12).toFixed(1)} doz)
                      </option>
                    ))}
                </select>
              </Field>
            </div>

            <Field label="Delivery Challan Number" required>
              <input
                required
                value={form.challanNumber}
                onChange={(e) => setForm({ ...form, challanNumber: e.target.value })}
                placeholder="e.g. DC-2026-001"
              />
            </Field>

            <Field label="Dispatch Outward Date" required>
              <input
                type="date"
                required
                value={form.dispatchDate}
                onChange={(e) => setForm({ ...form, dispatchDate: e.target.value })}
              />
            </Field>
          </div>

          {/* Real-Time 4-Way Reconciliation Card */}
          {selectedOrder && (
            <div className="rounded-xl border border-teal-500/25 bg-teal-500/[0.05] p-3 text-xs space-y-2">
              <div className="flex items-center justify-between border-b border-teal-500/20 pb-1.5">
                <span className="font-extrabold text-teal-800 dark:text-teal-300">
                  Order Fulfilment Reconciliation Matrix:
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Ready in Packaging: <strong className="text-teal-600">{selectedOrder.summary?.readyToDispatch || 0} pcs</strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">1. Total Requested</span>
                  <span className="font-display text-sm font-black text-slate-900 dark:text-white">
                    {(requestedPcs / 12).toFixed(1)} doz
                  </span>
                  <span className="block text-[10px] text-slate-400">({requestedPcs} pcs)</span>
                </div>

                <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">2. Previously Supplied</span>
                  <span className="font-display text-sm font-black text-blue-600 dark:text-blue-400">
                    {(previouslySuppliedPcs / 12).toFixed(1)} doz
                  </span>
                  <span className="block text-[10px] text-slate-400">({previouslySuppliedPcs} pcs)</span>
                </div>

                <div className="rounded bg-white dark:bg-slate-900 p-2 border border-teal-500/30">
                  <span className="text-[10px] text-teal-600 uppercase font-bold block">3. Being Dispatched</span>
                  <span className="font-display text-sm font-black text-teal-600 dark:text-teal-400">
                    {(dispatchingPcs / 12).toFixed(1)} doz
                  </span>
                  <span className="block text-[10px] text-slate-400">({dispatchingPcs} pcs)</span>
                </div>

                <div className="rounded bg-white dark:bg-slate-900 p-2 border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">4. Remaining Due</span>
                  <span className="font-display text-sm font-black text-amber-600 dark:text-amber-400">
                    {(remainingPcs / 12).toFixed(1)} doz
                  </span>
                  <span className="block text-[10px] text-slate-400">({remainingPcs} pcs)</span>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Dispatched Quantity (Pieces)" required>
              <input
                type="number"
                min="1"
                required
                value={form.pieces}
                onChange={(e) => setForm({ ...form, pieces: e.target.value })}
                placeholder="e.g. 720"
                className="font-mono font-bold"
              />
            </Field>

            <Field label="Total Cartons / Packages Count" required>
              <input
                type="number"
                min="1"
                required
                value={form.packages}
                onChange={(e) => setForm({ ...form, packages: e.target.value })}
                placeholder="e.g. 6 cartons"
                className="font-mono font-bold"
              />
            </Field>

            <Field label="Transport Carrier / Agency">
              <input
                value={form.transport}
                onChange={(e) => setForm({ ...form, transport: e.target.value })}
                placeholder="e.g. VRL Logistics, Self Delivery"
              />
            </Field>

            <Field label="Vehicle Registration Number">
              <input
                value={form.vehicle}
                onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
                placeholder="e.g. TN 38 BX 4119"
              />
            </Field>

            <Field label="Authorized Recipient Person">
              <input
                value={form.recipient}
                onChange={(e) => setForm({ ...form, recipient: e.target.value })}
                placeholder="e.g. Warehouse In-charge"
              />
            </Field>

            <Field label="Challan Dispatch Notes">
              <input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="e.g. Intact master packing seals"
              />
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Complete Dispatch & Update Inventory</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
