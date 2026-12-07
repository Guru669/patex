import { useEffect, useState } from 'react';
import api, { openBlob } from '../api';
import { Button, Card, ErrorBanner, Field, PageHeader } from '../components/UI';
import { errorMessage, money, qty } from '../lib/format';

export default function Reports() {
  const [filters, setFilters] = useState({ from: '', to: '', company: '', city: '', period: 'daily' });
  const [companies, setCompanies] = useState([]);
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/companies', { params: { limit: 100 } }).then((r) => setCompanies(r.data.items));
  }, []);

  async function run() {
    try {
      const [summary, p] = await Promise.all([
        api.get('/reports', { params: filters }),
        api.get('/reports/period', { params: filters })
      ]);
      setData(summary.data);
      setPeriod(p.data.items);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="print-area">
      <PageHeader
        title="Reports"
        subtitle="All figures come from saved transactions. Filters apply across company, location, order and dates."
        actions={
          <div className="no-print flex gap-2">
            <Button variant="secondary" onClick={() => openBlob('/reports/export.xlsx', 'patex-report.xlsx')}>
              Excel
            </Button>
            <Button variant="secondary" onClick={() => openBlob('/reports/export.pdf')}>
              PDF
            </Button>
            <Button variant="secondary" onClick={() => window.print()}>
              Print
            </Button>
          </div>
        }
      />
      <ErrorBanner error={error} onClose={() => setError('')} />
      <Card className="no-print mb-4 grid gap-3 md:grid-cols-5">
        <Field label="From">
          <input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} />
        </Field>
        <Field label="To">
          <input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} />
        </Field>
        <Field label="Company">
          <select value={filters.company} onChange={(e) => setFilters({ ...filters, company: e.target.value })}>
            <option value="">All</option>
            {companies.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="City">
          <input value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} />
        </Field>
        <div className="flex items-end">
          <Button onClick={run}>Run report</Button>
        </div>
      </Card>
      {data && (
        <div className="grid gap-4 md:grid-cols-4">
          {Object.entries(data.metrics).map(([k, v]) => (
            <Card key={k}>
              <p className="text-xs uppercase text-slate-500">{k}</p>
              <p className="font-display text-xl">{qty(v)}</p>
            </Card>
          ))}
        </div>
      )}
      {data?.financials && (
        <Card className="mt-4">
          <h2 className="mb-2 font-semibold">Recorded finance</h2>
          <p>Client receipts: {money(data.financials.clientReceipts)}</p>
          <p>Stitching paid / advances: {money(data.financials.stitchingPaid)}</p>
          <p>Expenses: {money(data.financials.expenses)}</p>
          <p>
            Estimated profit:{' '}
            {data.financials.estimatedProfit == null ? data.financials.profitNote : money(data.financials.estimatedProfit)}
          </p>
        </Card>
      )}
      {!!period.length && (
        <Card className="mt-4">
          <h2 className="mb-2 font-semibold">Production by period</h2>
          {period.map((row) => (
            <p key={row.period} className="text-sm">
              {row.period}: stitched {qty(row.stitched)} · packed {qty(row.packed)} · dispatched {qty(row.dispatched)}
            </p>
          ))}
        </Card>
      )}
      {data?.pendingOverdue?.length > 0 && (
        <Card className="mt-4">
          <h2 className="mb-2 font-semibold">Overdue orders</h2>
          {data.pendingOverdue.map((o) => (
            <p key={o._id} className="text-sm">
              {o.orderNumber} — {o.company?.name} — {o.status}
            </p>
          ))}
        </Card>
      )}
    </div>
  );
}
