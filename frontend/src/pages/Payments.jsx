import { useEffect, useState } from 'react';
import api from '../api';
import { Button, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination } from '../components/UI';
import { errorMessage, dateText, money } from '../lib/format';

export default function Payments() {
  const [rows, setRows] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [companies, setCompanies] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    date: new Date().toISOString().slice(0, 10),
    method: 'cash',
    reference: '',
    category: '',
    notes: '',
    company: '',
    worker: ''
  });

  async function load(page = 1) {
    setRows((await api.get('/payments', { params: { page } })).data);
  }

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
    api.get('/companies', { params: { limit: 100 } }).then((r) => setCompanies(r.data.items));
    api.get('/workers', { params: { limit: 100 } }).then((r) => setWorkers(r.data.items));
  }, []);

  return (
    <div>
      <PageHeader
        title="Expenses & payments"
        subtitle="Record only actual amounts. Estimated profit is calculated in Reports when both receipts and costs exist."
        actions={<Button onClick={() => setOpen(true)}>New entry</Button>}
      />
      <ErrorBanner error={error} onClose={() => setError('')} />
      <div className="table-wrap">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left dark:bg-slate-800">
            <tr>
              {['Number', 'Type', 'Amount', 'Method', 'Date', 'Notes'].map((h) => (
                <th key={h} className="px-4 py-3">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.items.map((p) => (
              <tr key={p._id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="px-4 py-3">{p.paymentNumber}</td>
                <td className="px-4 py-3">{p.type}</td>
                <td className="px-4 py-3">{money(p.amount)}</td>
                <td className="px-4 py-3">{p.method}</td>
                <td className="px-4 py-3">{dateText(p.date)}</td>
                <td className="px-4 py-3">{p.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.items.length && <Empty title="No payments" text="Stitching payouts, advances, expenses and client receipts appear here." />}
      </div>
      <Pagination page={rows.page} total={rows.total} limit={rows.limit} onPage={load} />
      <Modal open={open} title="Payment / expense" onClose={() => setOpen(false)}>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.post('/payments', { ...form, amount: Number(form.amount) });
              setOpen(false);
              await load();
            } catch (err) {
              setError(errorMessage(err));
            }
          }}
        >
          <Field label="Type">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="expense">expense</option>
              <option value="worker_advance">worker_advance</option>
              <option value="client_receipt">client_receipt</option>
            </select>
          </Field>
          <Field label="Amount">
            <input required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </Field>
          <Field label="Method">
            <input value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} />
          </Field>
          <Field label="Company (client receipts)">
            <select value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })}>
              <option value="">None</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Worker (advances)">
            <select value={form.worker} onChange={(e) => setForm({ ...form, worker: e.target.value })}>
              <option value="">None</option>
              {workers.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Notes">
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <Button>Save</Button>
        </form>
      </Modal>
    </div>
  );
}
