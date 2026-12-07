import { useEffect, useState } from 'react';
import api from '../api';
import { Button, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination } from '../components/UI';
import { errorMessage, dateText, qty } from '../lib/format';

export default function Packing() {
  const [rows, setRows] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [orders, setOrders] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    order: '',
    packingDate: new Date().toISOString().slice(0, 10),
    piecesPacked: '',
    piecesPerPackage: 12,
    rejectedPieces: 0,
    isCorrection: false,
    notes: ''
  });

  async function load(page = 1) {
    setRows((await api.get('/packing', { params: { page } })).data);
  }

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
    api.get('/orders', { params: { limit: 100 } }).then((r) => setOrders(r.data.items));
  }, []);

  return (
    <div>
      <PageHeader
        title="Bulk packing"
        subtitle="Pack stitched stock into dozens or cartons. The same pieces cannot be packed twice."
        actions={<Button onClick={() => setOpen(true)}>New packing batch</Button>}
      />
      <ErrorBanner error={error} onClose={() => setError('')} />
      <div className="table-wrap">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left dark:bg-slate-800">
            <tr>
              {['Packing', 'Order', 'Date', 'Pieces', 'Dozens', 'Cartons'].map((h) => (
                <th key={h} className="px-4 py-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.items.map((p) => (
              <tr key={p._id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="px-4 py-3">{p.packingNumber}</td>
                <td className="px-4 py-3">{p.order?.orderNumber}</td>
                <td className="px-4 py-3">{dateText(p.packingDate)}</td>
                <td className="px-4 py-3">{qty(p.piecesPacked)}</td>
                <td className="px-4 py-3">{qty(p.dozensPacked)}</td>
                <td className="px-4 py-3">{qty(p.cartonCount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.items.length && <Empty title="No packing batches" text="Pack only from eligible stitched quantity." />}
      </div>
      <Pagination page={rows.page} total={rows.total} limit={rows.limit} onPage={load} />
      <Modal open={open} title="Packing batch" onClose={() => setOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.post('/packing', {
                ...form,
                piecesPacked: Number(form.piecesPacked),
                piecesPerPackage: Number(form.piecesPerPackage),
                rejectedPieces: Number(form.rejectedPieces || 0)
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
                  {o.orderNumber} · stitched {qty(o.summary?.stitchedPieces)} · packed {qty(o.summary?.packedPieces)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pieces packed">
            <input required value={form.piecesPacked} onChange={(e) => setForm({ ...form, piecesPacked: e.target.value })} />
          </Field>
          <Field label="Pieces per package/carton">
            <input value={form.piecesPerPackage} onChange={(e) => setForm({ ...form, piecesPerPackage: e.target.value })} />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isCorrection} onChange={(e) => setForm({ ...form, isCorrection: e.target.checked })} />
            This is a documented correction (allows packing beyond current eligible stock)
          </label>
          <Button>Save packing</Button>
        </form>
      </Modal>
    </div>
  );
}
