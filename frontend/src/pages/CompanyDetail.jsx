import { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  FileText,
  CreditCard,
  PackageOpen,
  ClipboardList,
  Truck,
  Receipt,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Plus,
  ArrowRight,
  TrendingUp,
  Tag
} from 'lucide-react';
import api from '../api';
import { Badge, Button, Card, Confirm, ErrorBanner, Field, PageHeader, statusTone, DataTable, Modal } from '../components/UI';
import { errorMessage, money, qty } from '../lib/format';
import { useTranslation } from '../context';

export default function CompanyDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, language } = useTranslation();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [editModal, setEditModal] = useState(false);
  const [companyForm, setCompanyForm] = useState({});

  async function load() {
    setLoading(true);
    try {
      const res = await api.get(`/companies/${id}/360`);
      setData(res.data);
      setCompanyForm(res.data.company || {});
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function saveCompany(e) {
    e.preventDefault();
    try {
      await api.put(`/companies/${id}`, companyForm);
      setEditModal(false);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function toggleStatus() {
    try {
      const nextStatus = company.status === 'active' ? 'inactive' : 'active';
      await api.put(`/companies/${id}`, { ...company, status: nextStatus });
      setConfirm(false);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (loading && !data) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
        <p className="mt-3 text-xs font-semibold">Loading 360° enterprise profile…</p>
      </div>
    );
  }

  const company = data?.company || {};
  const metrics = data?.metrics || {};
  const orders = data?.orders || [];
  const receipts = data?.materialReceipts || [];
  const dispatches = data?.dispatches || [];
  const payments = data?.payments || [];
  const timeline = data?.timeline || [];

  const tabs = [
    { id: 'overview', label: 'Enterprise Overview', count: null },
    { id: 'orders', label: 'Production Orders', count: orders.length },
    { id: 'receipts', label: 'Inward Materials (GRN)', count: receipts.length },
    { id: 'dispatches', label: 'Outbound Dispatches', count: dispatches.length },
    { id: 'payments', label: 'Financial Ledger & Dues', count: payments.length },
    { id: 'timeline', label: 'Audit Timeline', count: timeline.length }
  ];

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Page Header */}
      <PageHeader
        title={company.name}
        subtitle={`${company.companyCode} · ${company.city || 'Tiruppur'}, ${company.state || 'Tamil Nadu'}`}
        breadcrumbs={[
          { label: 'Client Enterprises', link: '/companies' },
          { label: company.name || 'Company Profile' }
        ]}
        actions={
          <>
            <span
              className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase tracking-wider border ${
                data?.isSupplier && data?.isCustomer
                  ? 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/25'
                  : data?.isSupplier
                  ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/25'
                  : 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/25'
              }`}
            >
              {data?.role || 'Commercial Partner'}
            </span>
            <Badge tone={statusTone(company.status)}>{company.status}</Badge>
            <Button variant="secondary" onClick={() => setEditModal(true)}>
              Edit Details
            </Button>
            <Button
              variant={company.status === 'active' ? 'danger' : 'primary'}
              onClick={() => setConfirm(true)}
            >
              {company.status === 'active' ? 'Deactivate' : 'Reactivate'}
            </Button>
          </>
        }
      />

      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* Enterprise 360° Hero Scorecard */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Sales / Order Value */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Gross Commercial Value</span>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white num-tabular">
            {money(metrics.totalOrderValue || 0)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Total invoiced order volume</p>
        </div>

        {/* Outstanding Receivables */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500">Uncollected Balance</span>
          <p className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400 num-tabular">
            {money(metrics.outstandingBalance || 0)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Paid: {money(metrics.totalReceivedAmount || 0)}</p>
        </div>

        {/* Physical Volume Ordered vs Dispatched */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-500">Order Fulfilment Rate</span>
          <p className="mt-2 text-2xl font-black text-teal-600 dark:text-teal-400 num-tabular">
            {metrics.fulfillmentRate || 0}%
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {metrics.dispatchedDozens || 0} / {metrics.orderedDozens || 0} dozens delivered
          </p>
        </div>

        {/* Inward Materials Volume */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-blue-500">Inward Material Received</span>
          <p className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400 num-tabular">
            {metrics.totalBoxesReceived || 0} boxes
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">{metrics.totalDozensReceived || 0} dozens fabric bundles</p>
        </div>
      </div>

      {/* 360 Navigation Tabs */}
      <div className="flex overflow-x-auto border-b border-slate-200 dark:border-slate-800 gap-1 pb-px">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? 'border-teal-500 text-teal-600 dark:text-teal-400 bg-teal-500/[0.04]'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== null && (
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.2 text-[10px] font-extrabold text-slate-600 dark:text-slate-300">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: ENTERPRISE OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Company Business Metadata (2 Cols) */}
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                Corporate Registration & Commercial Profile
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Enterprise Name</span>
                  <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">{company.name}</p>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Company Code</span>
                  <p className="font-mono font-bold text-teal-600 dark:text-teal-400 mt-0.5">{company.companyCode}</p>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tax Registration (GSTIN)</span>
                  <p className="font-mono text-slate-700 dark:text-slate-300 mt-0.5">{company.taxDetails || 'Unspecified'}</p>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Payment Terms</span>
                  <p className="font-semibold text-slate-700 dark:text-slate-300 mt-0.5">{company.paymentTerms || 'Standard Wholesale'}</p>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Primary Contact Person</span>
                  <p className="font-semibold text-slate-700 dark:text-slate-300 mt-0.5">{company.contactPerson || 'Managing Partner'}</p>
                </div>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Official Contact</span>
                  <p className="text-slate-700 dark:text-slate-300 mt-0.5">{company.phone || 'N/A'} · {company.email || 'N/A'}</p>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Facility Address & Location</span>
                  <p className="text-slate-700 dark:text-slate-300 mt-0.5">
                    {company.address ? `${company.address}, ` : ''}
                    {[company.area, company.city, company.district, company.state, company.country]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                </div>
                {company.notes && (
                  <div className="sm:col-span-2 rounded-lg bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200/60 dark:border-slate-800">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Operational Notes</span>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">{company.notes}</p>
                  </div>
                )}
              </div>
            </Card>

            {/* Products Ordered & Materials Supplied Matrix */}
            <div className="grid gap-4 sm:grid-cols-2">
              <Card>
                <h4 className="text-xs font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400 mb-3 flex items-center gap-1.5">
                  <ClipboardList size={14} />
                  Wholesale Trunk SKUs Ordered
                </h4>
                {(data?.productsOrdered || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No finished garments ordered yet.</p>
                ) : (
                  <div className="space-y-2">
                    {data.productsOrdered.map((p, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-slate-900/60 text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{p.name}</span>
                        <span className="font-mono text-teal-600 font-bold">{p.dozens.toFixed(1)} doz ({p.pieces} pcs)</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card>
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-3 flex items-center gap-1.5">
                  <PackageOpen size={14} />
                  Materials Received (Supplied)
                </h4>
                {(data?.materialsSupplied || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No raw materials supplied yet.</p>
                ) : (
                  <div className="space-y-2">
                    {data.materialsSupplied.map((m, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 rounded bg-slate-50 dark:bg-slate-900/60 text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">{m.name}</span>
                        <span className="font-mono text-blue-600 font-bold">{m.bundles} {m.unit}</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>

          {/* Quick Actions & Recent Timeline (1 Col) */}
          <div className="space-y-6">
            <Card>
              <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
                Quick Partner Operations
              </h3>
              <div className="space-y-2">
                <Button
                  variant="primary"
                  onClick={() => navigate('/orders')}
                  className="w-full !justify-start"
                >
                  <Plus size={14} />
                  <span>Issue New Production Order</span>
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => navigate('/receipts')}
                  className="w-full !justify-start"
                >
                  <PackageOpen size={14} />
                  <span>Record Inward Goods Receipt (GRN)</span>
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => navigate('/dispatch')}
                  className="w-full !justify-start"
                >
                  <Truck size={14} />
                  <span>Create Outbound Delivery Challan</span>
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => navigate('/payments')}
                  className="w-full !justify-start"
                >
                  <Receipt size={14} />
                  <span>Record Client Payment Receipt</span>
                </Button>
              </div>
            </Card>

            <Card>
              <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
                Latest Activity
              </h3>
              <div className="space-y-3">
                {timeline.slice(0, 5).map((act) => (
                  <div key={act.id} className="text-xs border-l-2 border-teal-500 pl-3 py-1">
                    <p className="font-bold text-slate-800 dark:text-slate-100">{act.title}</p>
                    <p className="text-[11px] text-slate-400">{act.description}</p>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {new Date(act.date).toLocaleDateString('en-GB')}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS */}
      {activeTab === 'orders' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              Production Orders History ({orders.length})
            </h3>
            <Button onClick={() => navigate('/orders')}>+ Create Order</Button>
          </div>
          <DataTable
            columns={[
              {
                header: 'Order Number',
                accessor: 'orderNumber',
                render: (val, r) => (
                  <Link to={`/orders/${r._id}`} className="font-mono font-bold text-teal-600 hover:underline">
                    {val}
                  </Link>
                )
              },
              { header: 'Product Specification', accessor: 'product' },
              {
                header: 'Volume (Dozens)',
                accessor: 'quantities',
                render: (val) => `${(val?.orderedPieces / 12).toFixed(1)} doz (${val?.orderedPieces || 0} pcs)`
              },
              {
                header: 'Fulfilled',
                accessor: 'quantities',
                render: (val) => `${(val?.dispatchedPieces / 12).toFixed(1)} doz`
              },
              {
                header: 'Status',
                accessor: 'status',
                render: (val) => <Badge tone={statusTone(val)}>{val}</Badge>
              },
              {
                header: 'Delivery Date',
                accessor: 'expectedDeliveryDate',
                render: (val) => (val ? new Date(val).toLocaleDateString('en-GB') : 'Unspecified')
              }
            ]}
            data={orders}
            exportFilename={`${company.companyCode}-orders`}
          />
        </Card>
      )}

      {/* TAB 3: GOODS RECEIPTS (INWARD) */}
      {activeTab === 'receipts' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              Inward Material Goods Receipts ({receipts.length})
            </h3>
            <Button onClick={() => navigate('/receipts')}>+ Record Inward GRN</Button>
          </div>
          <DataTable
            columns={[
              { header: 'Receipt Code', accessor: 'receiptNumber', render: (val) => <strong className="font-mono">{val}</strong> },
              { header: 'Challan Number', accessor: 'challanNumber' },
              { header: 'Cutting Source', accessor: 'source' },
              {
                header: 'Material Lines',
                accessor: 'items',
                render: (items) => `${items?.length || 0} material line(s)`
              },
              {
                header: 'Receipt Date',
                accessor: 'receiptDate',
                render: (val) => new Date(val).toLocaleDateString('en-GB')
              },
              {
                header: 'Status',
                accessor: 'status',
                render: (val) => <Badge tone={statusTone(val)}>{val}</Badge>
              }
            ]}
            data={receipts}
            exportFilename={`${company.companyCode}-receipts`}
          />
        </Card>
      )}

      {/* TAB 4: DISPATCHES */}
      {activeTab === 'dispatches' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              Outbound Dispatches & Challans ({dispatches.length})
            </h3>
            <Button onClick={() => navigate('/dispatch')}>+ Generate Dispatch</Button>
          </div>
          <DataTable
            columns={[
              { header: 'Dispatch Code', accessor: 'dispatchNumber', render: (val) => <strong className="font-mono">{val}</strong> },
              { header: 'Challan Number', accessor: 'challanNumber' },
              { header: 'Delivered Volume', accessor: 'pieces', render: (val, r) => `${r.dozens || (val / 12).toFixed(1)} doz (${val} pcs)` },
              { header: 'Packaging', accessor: 'packages', render: (val) => `${val || 0} cartons` },
              { header: 'Transport / Vehicle', accessor: 'transport', render: (val, r) => `${val || ''} ${r.vehicle ? `(${r.vehicle})` : ''}` },
              { header: 'Dispatch Date', accessor: 'dispatchDate', render: (val) => new Date(val).toLocaleDateString('en-GB') }
            ]}
            data={dispatches}
            exportFilename={`${company.companyCode}-dispatches`}
          />
        </Card>
      )}

      {/* TAB 5: PAYMENTS & FINANCIAL LEDGER */}
      {activeTab === 'payments' && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              Commercial Financial Ledger & Transactions ({payments.length})
            </h3>
            <Button onClick={() => navigate('/payments')}>+ Record Payment</Button>
          </div>
          <DataTable
            columns={[
              { header: 'Payment Code', accessor: 'paymentNumber', render: (val) => <strong className="font-mono">{val}</strong> },
              {
                header: 'Transaction Type',
                accessor: 'type',
                render: (val) => (
                  <Badge tone={val === 'client_receipt' ? 'green' : 'amber'}>
                    {val === 'client_receipt' ? 'Client Receipt (Credit)' : val}
                  </Badge>
                )
              },
              { header: 'Amount', accessor: 'amount', render: (val) => <strong className="font-mono text-emerald-600">{money(val)}</strong> },
              { header: 'Payment Method', accessor: 'method', render: (val) => String(val).toUpperCase() },
              { header: 'Reference ID', accessor: 'reference' },
              { header: 'Date', accessor: 'date', render: (val) => new Date(val).toLocaleDateString('en-GB') }
            ]}
            data={payments}
            exportFilename={`${company.companyCode}-financial-ledger`}
          />
        </Card>
      )}

      {/* TAB 6: UNIFIED AUDIT TIMELINE */}
      {activeTab === 'timeline' && (
        <Card>
          <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            Chronological Audit History ({timeline.length} Events)
          </h3>
          <div className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-4 space-y-6 py-2">
            {timeline.map((event) => (
              <div key={event.id} className="relative pl-6">
                <span className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-2 border-white dark:border-[#0f172a] bg-teal-500" />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{event.title}</p>
                  <span className="text-[11px] font-mono text-slate-400">
                    {new Date(event.date).toLocaleDateString('en-GB')} {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{event.description}</p>
                {event.link && (
                  <Link to={event.link} className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:underline mt-1">
                    <span>Inspect record</span>
                    <ExternalLink size={11} />
                  </Link>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Edit Company Modal */}
      <Modal open={editModal} title="Edit Corporate Partner Information" onClose={() => setEditModal(false)}>
        <form onSubmit={saveCompany} className="grid gap-4 sm:grid-cols-2 text-xs">
          <Field label="Enterprise Registered Name" required>
            <input
              value={companyForm.name || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
              required
            />
          </Field>
          <Field label="Tax Registration (GSTIN)">
            <input
              value={companyForm.taxDetails || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, taxDetails: e.target.value })}
            />
          </Field>
          <Field label="Contact Person">
            <input
              value={companyForm.contactPerson || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, contactPerson: e.target.value })}
            />
          </Field>
          <Field label="Contact Phone Number">
            <input
              value={companyForm.phone || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
            />
          </Field>
          <Field label="Email Address">
            <input
              type="email"
              value={companyForm.email || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
            />
          </Field>
          <Field label="Payment Terms">
            <input
              value={companyForm.paymentTerms || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, paymentTerms: e.target.value })}
              placeholder="e.g. Net 15 Days, 50% Advance"
            />
          </Field>
          <Field label="City">
            <input
              value={companyForm.city || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
            />
          </Field>
          <Field label="State">
            <input
              value={companyForm.state || ''}
              onChange={(e) => setCompanyForm({ ...companyForm, state: e.target.value })}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Physical Facility Address">
              <textarea
                rows={2}
                value={companyForm.address || ''}
                onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Operational Notes">
              <textarea
                rows={2}
                value={companyForm.notes || ''}
                onChange={(e) => setCompanyForm({ ...companyForm, notes: e.target.value })}
              />
            </Field>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" type="button" onClick={() => setEditModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Confirm
        open={confirm}
        title={company.status === 'active' ? 'Deactivate Company' : 'Reactivate Company'}
        text={`Are you sure you want to ${
          company.status === 'active' ? 'deactivate' : 'reactivate'
        } ${company.name}? All historical orders and ledgers remain preserved.`}
        onConfirm={toggleStatus}
        onClose={() => setConfirm(false)}
      />
    </div>
  );
}
