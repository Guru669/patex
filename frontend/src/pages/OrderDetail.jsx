import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Printer,
  Calendar,
  Building2,
  PackageOpen,
  Scissors,
  Boxes,
  Truck,
  CheckCircle2,
  Clock,
  ArrowRight,
  AlertTriangle
} from 'lucide-react';
import api, { openBlob } from '../api';
import { Badge, Button, Card, Confirm, ErrorBanner, PageHeader, statusTone } from '../components/UI';
import { errorMessage, money, qty } from '../lib/format';
import { useTranslation } from '../context';

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useTranslation();

  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function confirmOrder() {
    try {
      await api.post(`/orders/${id}/status`, { status: 'Confirmed' });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function cancelOrder() {
    try {
      await api.post(`/orders/${id}/status`, { status: 'Cancelled', reason: 'Cancelled by owner' });
      setCancelOpen(false);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (loading && !order) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
        <p className="mt-2 text-xs">Loading production order details…</p>
      </div>
    );
  }

  const q = order.summary || order.quantities || {};
  const orderedPcs = q.orderedPieces || 0;
  const dispatchedPcs = q.dispatchedPieces || 0;
  const pendingPcs = Math.max(0, orderedPcs - dispatchedPcs);
  const orderedDoz = (orderedPcs / 12).toFixed(1);
  const dispatchedDoz = (dispatchedPcs / 12).toFixed(1);
  const pendingDoz = (pendingPcs / 12).toFixed(1);

  const fulfillmentRate = orderedPcs > 0 ? Math.round((dispatchedPcs / orderedPcs) * 100) : 0;

  const totalOrderValue = (order.lines || []).reduce(
    (s, l) => s + (Number(l.pieces) || 0) * (Number(l.rate) || 0),
    0
  );

  const stages = [
    { label: 'Confirmed Order', pcs: q.orderedPieces, doz: (q.orderedPieces / 12).toFixed(1), icon: Calendar },
    { label: 'Material Inward', pcs: q.materialReceivedPieces, doz: (q.materialReceivedPieces / 12).toFixed(1), icon: PackageOpen },
    { label: 'Stitched Output', pcs: q.stitchedPieces, doz: (q.stitchedPieces / 12).toFixed(1), icon: Scissors },
    { label: 'Packed & Cartoned', pcs: q.packedPieces, doz: (q.packedPieces / 12).toFixed(1), icon: Boxes },
    { label: 'Dispatched to Buyer', pcs: q.dispatchedPieces, doz: (q.dispatchedPieces / 12).toFixed(1), icon: Truck }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={order.orderNumber}
        subtitle={`${order.company?.name} · ${order.product}`}
        breadcrumbs={[
          { label: 'Production Orders', link: '/orders' },
          { label: order.orderNumber }
        ]}
        actions={
          <>
            <Badge tone={statusTone(order.status)}>{order.status}</Badge>
            {order.status === 'Draft' && (
              <Button onClick={confirmOrder}>
                Confirm Order
              </Button>
            )}
            {order.status !== 'Cancelled' && order.status !== 'Completed' && (
              <Button variant="danger" onClick={() => setCancelOpen(true)}>
                Cancel
              </Button>
            )}
            <Button variant="secondary" onClick={() => openBlob(`/orders/${id}/print`)}>
              <Printer size={13} />
              <span>Print Production Sheet</span>
            </Button>
          </>
        }
      />

      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* Production Pipeline Progress Banner */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
              Manufacturing Stage Execution & Fulfilment
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Target Delivery: {order.expectedDeliveryDate ? new Date(order.expectedDeliveryDate).toLocaleDateString('en-GB') : 'Unspecified'} · Commercial Value: <strong className="text-emerald-600 font-mono">₹{totalOrderValue.toLocaleString('en-IN')}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-teal-600 dark:text-teal-400">
              {fulfillmentRate}% Completed
            </span>
            <div className="w-32 bg-slate-200 dark:bg-slate-800 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-teal-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${fulfillmentRate}%` }}
              />
            </div>
          </div>
        </div>

        {/* 5-Stage Metrics Grid */}
        <div className="grid gap-3 sm:grid-cols-5 text-xs">
          {stages.map((st, idx) => {
            const Icon = st.icon;
            return (
              <div
                key={idx}
                className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-col justify-between"
              >
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider">{st.label}</span>
                  <Icon size={14} className="text-teal-500" />
                </div>
                <div>
                  <p className="font-display text-lg font-black text-slate-900 dark:text-white num-tabular">
                    {st.doz} doz
                  </p>
                  <p className="text-[11px] font-mono text-slate-400">({(st.pcs || 0).toLocaleString()} pcs)</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Line Items Table with Explicit Units */}
      <Card>
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
          <div>
            <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
              Size & Style Line Breakdown
            </h3>
            <p className="text-xs text-slate-400">Quantities, per-dozen conversion, and agreed unit pricing</p>
          </div>
          <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300">
            Total Ordered: {orderedDoz} dozens ({orderedPcs.toLocaleString()} pcs)
          </span>
        </div>

        <div className="table-wrap">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th>Style Configuration</th>
                <th>Size</th>
                <th>Colour</th>
                <th>Pieces (Pcs)</th>
                <th>Dozens</th>
                <th>Agreed Rate</th>
                <th className="text-right">Line Total</th>
              </tr>
            </thead>
            <tbody>
              {order.lines.map((line) => {
                const lineTotal = (Number(line.pieces) || 0) * (Number(line.rate) || 0);
                const dozens = ((Number(line.pieces) || 0) / 12).toFixed(1);
                return (
                  <tr key={line._id}>
                    <td className="px-4 py-3 font-semibold text-xs text-slate-800 dark:text-slate-200">
                      {line.style || order.product}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{line.size}</td>
                    <td className="px-4 py-3 text-xs">{line.colour || 'Standard'}</td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900 dark:text-white">
                      {(Number(line.pieces) || 0).toLocaleString()} pcs
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-teal-600 dark:text-teal-400 font-bold">
                      {dozens} doz
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      ₹{line.rate} / pc
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900 dark:text-white text-right">
                      ₹{lineTotal.toLocaleString('en-IN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {order.specialInstructions && (
          <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 p-3 text-xs">
            <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400 block mb-0.5">
              Special Cutting & Packaging Instructions
            </span>
            <p className="text-slate-700 dark:text-slate-300">{order.specialInstructions}</p>
          </div>
        )}
      </Card>

      {/* Partner Link Callout */}
      <div className="flex items-center justify-between rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0f172a] p-4 text-xs">
        <div className="flex items-center gap-3">
          <Building2 size={18} className="text-teal-500" />
          <div>
            <span className="font-bold text-slate-800 dark:text-slate-200">{order.company?.name}</span>
            <span className="block text-[11px] text-slate-400">View complete partner ledger and historical orders</span>
          </div>
        </div>
        <Button variant="secondary" onClick={() => navigate(`/companies/${order.company?._id}`)}>
          <span>Open 360° Profile</span>
          <ArrowRight size={13} />
        </Button>
      </div>

      <Confirm
        open={cancelOpen}
        title="Cancel Production Order?"
        text="Cancelling this order stops future stitching batches and dispatches. All existing audit records remain intact."
        onConfirm={cancelOrder}
        onClose={() => setCancelOpen(false)}
      />
    </div>
  );
}
