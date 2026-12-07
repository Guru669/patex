import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Search, Plus, MapPin, Phone, Mail, ExternalLink, ArrowRight, ShieldCheck, Trash2 } from 'lucide-react';
import api from '../api';
import { Badge, Button, Card, Empty, ErrorBanner, Field, Modal, PageHeader, Pagination, statusTone } from '../components/UI';
import { errorMessage } from '../lib/format';
import { useTranslation } from '../context';

const blank = {
  name: '',
  country: 'India',
  state: 'Tamil Nadu',
  district: 'Tiruppur',
  city: 'Tiruppur',
  area: '',
  address: '',
  postalCode: '',
  contactPerson: '',
  phone: '',
  email: '',
  paymentTerms: 'Net 15 Days',
  taxDetails: '',
  notes: '',
  status: 'active'
};

export default function Companies() {
  const navigate = useNavigate();
  const { t, language } = useTranslation();
  const [rows, setRows] = useState({ items: [], total: 0, page: 1, limit: 20 });
  const [filters, setFilters] = useState({ q: '', country: '', state: '', district: '', city: '', area: '', status: '' });
  const [locations, setLocations] = useState({});
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function load(page = 1) {
    setLoading(true);
    try {
      const res = await api.get('/companies', { params: { ...filters, page } });
      setRows(res.data);
      const loc = await api.get('/companies/locations');
      setLocations(loc.data);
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
      const res = await api.post('/companies', form);
      setOpen(false);
      setForm(blank);
      await load(1);
      navigate(`/companies/${res.data._id}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Client & Supplier Enterprises"
        subtitle="Consolidated 360° directories of wholesale buyers, mills, cutting contractors, and distributors."
        breadcrumbs={[
          { label: 'Control Tower', link: '/dashboard' },
          { label: 'Enterprises' }
        ]}
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus size={14} />
            <span>Register New Company</span>
          </Button>
        }
      />

      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* Filter and Search Bar */}
      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative sm:col-span-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Search Directory</label>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              placeholder="Search company name, code, contact or phone…"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              className="!pl-9"
            />
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">City / Hub</label>
          <input
            list="cities-list"
            placeholder="e.g. Tiruppur, Coimbatore"
            value={filters.city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
          />
        </div>

        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Partner Status</label>
          <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
            <option value="">All Statuses</option>
            <option value="active">Active Partners</option>
            <option value="inactive">Inactive Partners</option>
          </select>
        </div>

        <div className="flex items-end gap-2">
          <Button onClick={() => load(1)} className="w-full !py-2">
            Filter Results
          </Button>
          {(filters.q || filters.city || filters.status) && (
            <Button
              variant="secondary"
              onClick={() => {
                setFilters({ q: '', country: '', state: '', district: '', city: '', area: '', status: '' });
                api.get('/companies', { params: { page: 1 } }).then((r) => setRows(r.data));
              }}
              className="!py-2"
            >
              Reset
            </Button>
          )}
        </div>
      </Card>

      <datalist id="cities-list">
        {(locations.cities || []).map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>

      {/* Directory Table */}
      <div className="table-wrap">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              <th>Enterprise Code</th>
              <th>Company Name</th>
              <th>Manufacturing Location</th>
              <th>Key Contact</th>
              <th>Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-slate-400">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
                  <p className="mt-2 text-xs">Loading enterprise directories…</p>
                </td>
              </tr>
            ) : rows.items.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <Empty
                    title="No companies registered yet"
                    text="Add a client wholesale enterprise or supplier mill to begin operations."
                  />
                </td>
              </tr>
            ) : (
              rows.items.map((c) => (
                <tr key={c._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-teal-600 dark:text-teal-400">
                    {c.companyCode}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/companies/${c._id}`}
                      className="font-display text-xs font-extrabold text-slate-900 dark:text-white hover:text-teal-500 hover:underline transition-colors block"
                    >
                      {c.name}
                    </Link>
                    {c.taxDetails && <span className="text-[10px] font-mono text-slate-400">{c.taxDetails}</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    <span className="flex items-center gap-1">
                      <MapPin size={12} className="text-slate-400 shrink-0" />
                      {[c.area, c.city, c.state].filter(Boolean).join(', ') || 'Unspecified'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    <p className="font-semibold">{c.contactPerson || 'Managing Officer'}</p>
                    <p className="text-[11px] text-slate-400 font-mono">{c.phone || c.email || '—'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right flex items-center justify-end gap-1.5">
                    <Button
                      variant="secondary"
                      onClick={() => navigate(`/companies/${c._id}`)}
                      className="!py-1 !px-2.5 !text-[11px]"
                    >
                      <span>360° Profile</span>
                      <ArrowRight size={11} />
                    </Button>
                    <Button
                      variant="danger"
                      className="!py-1 !px-2 !text-[11px]"
                      onClick={async () => {
                        if (window.confirm(`Delete company "${c.name}"?`)) {
                          try {
                            await api.delete(`/companies/${c._id}`);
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
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={rows.page} total={rows.total} limit={rows.limit} onPage={load} />

      {/* New Company Registration Modal */}
      <Modal open={open} title="Register Commercial Wholesale Partner" onClose={() => setOpen(false)}>
        <form className="grid gap-3 sm:grid-cols-2 text-xs" onSubmit={save}>
          <div className="sm:col-span-2">
            <Field label="Enterprise Registered Name" required>
              <input
                required
                placeholder="e.g. Apex Innerwear Distribution Ltd"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </Field>
          </div>

          <Field label="Contact Person">
            <input
              placeholder="e.g. K. Rajagopal"
              value={form.contactPerson}
              onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
            />
          </Field>

          <Field label="Phone / WhatsApp Number">
            <input
              placeholder="+91 98421 00000"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </Field>

          <Field label="Business Email Address">
            <input
              type="email"
              placeholder="procurement@partner.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </Field>

          <Field label="Tax Registration (GSTIN)">
            <input
              placeholder="e.g. 33AAACA1122K1Z9"
              value={form.taxDetails}
              onChange={(e) => setForm({ ...form, taxDetails: e.target.value })}
            />
          </Field>

          <Field label="City / Garment Hub">
            <input
              placeholder="e.g. Tiruppur"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            />
          </Field>

          <Field label="State / Region">
            <input
              placeholder="e.g. Tamil Nadu"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
            />
          </Field>

          <Field label="Commercial Payment Terms">
            <input
              placeholder="e.g. Net 15 Days, 50% Advance"
              value={form.paymentTerms}
              onChange={(e) => setForm({ ...form, paymentTerms: e.target.value })}
            />
          </Field>

          <Field label="Postal / ZIP Code">
            <input
              placeholder="e.g. 641602"
              value={form.postalCode}
              onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
            />
          </Field>

          <div className="sm:col-span-2">
            <Field label="Full Physical Facility Address">
              <textarea
                rows={2}
                placeholder="Street address, building number, landmark…"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </Field>
          </div>

          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Complete Registration</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
