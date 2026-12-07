import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  HelpCircle,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Package,
  Layers,
  ArrowRight,
  Truck,
  Building2,
  Boxes,
  Warehouse,
  ClipboardList,
  Wallet,
  Receipt,
  Scissors,
  CheckCircle2,
  Clock,
  Sparkles,
  Calendar,
  AlertCircle,
  Plus
} from 'lucide-react';
import api from '../api';
import { useTranslation } from '../context';
import { StatCard, ErrorBanner, Button, Badge } from '../components/UI';
import { errorMessage, money, qty } from '../lib/format';

export default function Dashboard() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState('all');

  function loadDashboard(selectedPeriod) {
    setLoading(true);
    api
      .get(`/dashboard?period=${selectedPeriod || period}`)
      .then((res) => setData(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadDashboard(period);
  }, [period]);

  const inv = data?.inventoryIntelligence || {};
  const comp = data?.companyIntelligence || {};
  const ord = data?.orderIntelligence || {};
  const fin = data?.financialIntelligence || {};
  const stockMovementData = data?.stockMovementData || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];
  const recentTransactions = data?.recentTransactions || [];

  const periodOptions = [
    { id: 'today', label: language === 'ta' ? 'இன்று' : 'Today' },
    { id: '7d', label: language === 'ta' ? 'கடந்த 7 நாட்கள்' : 'Last 7 Days' },
    { id: '30d', label: language === 'ta' ? 'கடந்த 30 நாட்கள்' : 'Last 30 Days' },
    { id: 'this_month', label: language === 'ta' ? 'இந்த மாதம்' : 'This Month' },
    { id: 'all', label: language === 'ta' ? 'அனைத்து காலமும்' : 'All-Time' }
  ];

  return (
    <div className="space-y-6">
      {/* Top Welcome & Business Period Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h2 className="font-display text-lg font-black tracking-tight text-slate-900 dark:text-white">
              {t('dash_title', 'Executive Wholesale & Production Operations')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {t('dash_subtitle', 'Real-time physical inventory, order pipeline commitments, and commercial cash ledger.')}
          </p>
        </div>

        {/* Date Period Filter Pills */}
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200/80 dark:border-slate-800 self-start sm:self-auto">
          {periodOptions.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                period === p.id
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* SECTION 1: EXECUTIVE INTELLIGENCE PILLARS (4 COMPACT KPI METRICS) */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Metric 1: Current Physical On-Hand Stock */}
        <StatCard
          title={t('physical_stock', 'Physical On-Hand Stock')}
          value={`${Number(inv.currentPhysicalPieces || 0).toLocaleString()} ${language === 'ta' ? 'துண்டுகள்' : 'pcs'}`}
          subvalue={`${(Number(inv.currentPhysicalPieces || 0) / 12).toFixed(1)} ${language === 'ta' ? 'டஜன் தொழிற்சாலையில்' : 'dozens in factory'}`}
          icon={Warehouse}
          tone="emerald"
          trend="up"
          trendLabel={`${language === 'ta' ? 'இருப்பில் உள்ளவை' : 'Available'}: ${Number(inv.availablePieces || 0).toLocaleString()} ${language === 'ta' ? 'துண்டுகள்' : 'pcs'}`}
          onClick={() => navigate('/inventory')}
        />

        {/* Metric 2: Today's Inward vs Outward Movement */}
        <StatCard
          title={t('today_inward_outward', "Today's Inward / Outward")}
          value={`${inv.boxesReceivedToday || 0} ${language === 'ta' ? 'வரவு' : 'in'} / ${inv.boxesDispatchedToday || 0} ${language === 'ta' ? 'அனுப்பியது' : 'out'}`}
          subvalue={`${inv.dozensReceivedToday || 0} ${language === 'ta' ? 'டஜன் வரவு' : 'doz rcvd'} · ${inv.dozensDispatchedToday || 0} ${language === 'ta' ? 'டஜன் டெஸ்பாட்ச்' : 'doz disp'}`}
          icon={Package}
          tone="blue"
          trend="up"
          trendLabel={`${inv.boxesReceivedPeriod || 0} ${language === 'ta' ? 'பெட்டிகள் வரவு' : 'boxes received in period'}`}
          onClick={() => navigate('/receipts')}
        />

        {/* Metric 3: Active Production Backlog */}
        <StatCard
          title={t('pending_demand', 'Pending Order Demand')}
          value={`${ord.pendingDozens || 0} ${language === 'ta' ? 'டஜன்' : 'dozens'}`}
          subvalue={`${Number(ord.pendingPieces || 0).toLocaleString()} ${language === 'ta' ? 'நிலுவை ஆடைகள்' : 'unfulfilled trunk pieces'}`}
          icon={ClipboardList}
          tone="amber"
          trend={Number(ord.overdueOrders || 0) > 0 ? 'alert' : 'up'}
          trendLabel={`${ord.overdueOrders || 0} ${language === 'ta' ? 'காலக்கெடு முடிந்தது' : 'overdue'} · ${ord.ordersDueToday || 0} ${language === 'ta' ? 'இன்று டெலிவரி' : 'due today'}`}
          onClick={() => navigate('/orders')}
        />

        {/* Metric 4: Customer Outstanding Balance */}
        <StatCard
          title={t('customer_receivables', 'Customer Receivables')}
          value={money(fin.customerOutstanding || 0)}
          subvalue={`${t('sales_turnover', 'Sales')}: ${money(fin.salesTurnover || 0)}`}
          icon={Wallet}
          tone="emerald"
          trend="up"
          trendLabel={`${language === 'ta' ? 'தையல் கூலி நிலுவை' : 'Workforce Wages'}: ${money(fin.supplierOutstanding || 0)}`}
          onClick={() => navigate('/payments')}
        />
      </div>

      {/* SECTION 2: DEEP DIVE PANELS (STOCK MOVEMENT FLOW CHART & UPCOMING CRITICAL DEADLINES) */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Stock Flow Area Chart (2 Cols) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a] lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-4 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {t('flow_chart_title', 'Fabric Inward & Finished Goods Dispatch Flow')}
                </h3>
                <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {language === 'ta' ? 'நேரலை தணிக்கை' : 'Live Audit Data'}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {t('flow_chart_sub', 'Authentic 14-day chronological comparison of received raw bundles vs dispatched cartons.')}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {t('inward_pcs', 'Inward (Pcs)')}
              </span>
              <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                {t('outward_pcs', 'Dispatched (Pcs)')}
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stockMovementData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="inwardGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="outwardGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                <XAxis dataKey="label" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#fff'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="inward"
                  name={language === 'ta' ? 'துணி வரவு (துண்டுகள்)' : 'Inward Material (Pcs)'}
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#inwardGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="outward"
                  name={language === 'ta' ? 'அனுப்பப்பட்ட ஆடைகள்' : 'Outward Dispatched (Pcs)'}
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fill="url(#outwardGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Critical Order Deadlines Panel (1 Col) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3 mb-3">
              <div>
                <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  {t('deadlines_title', 'Order Fulfilment Deadlines')}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {t('deadlines_sub', 'Next critical dispatch dates')}
                </p>
              </div>
              <Link to="/orders" className="text-[11px] font-bold text-emerald-600 hover:underline">
                {language === 'ta' ? 'அனைத்தும் →' : 'View All →'}
              </Link>
            </div>

            <div className="space-y-2.5">
              {upcomingDeadlines.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  <CheckCircle2 size={24} className="mx-auto text-emerald-500 mb-1" />
                  {language === 'ta' ? 'அவசர டெலிவரி தேதிகள் ஏதும் இல்லை.' : 'No pending order delivery deadlines.'}
                </div>
              ) : (
                upcomingDeadlines.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:border-emerald-500/40 cursor-pointer transition-all"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {order.orderNumber}
                      </span>
                      {order.isOverdue ? (
                        <span className="rounded bg-rose-500/15 text-rose-500 px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider border border-rose-500/25">
                          {language === 'ta' ? 'காலக்கெடு முடிந்தது' : 'OVERDUE'}
                        </span>
                      ) : order.isDueToday ? (
                        <span className="rounded bg-amber-500/15 text-amber-500 px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider border border-amber-500/25">
                          {language === 'ta' ? 'இன்று டெலிவரி' : 'DUE TODAY'}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-medium">
                          {new Date(order.deliveryDate).toLocaleDateString('en-GB')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[140px]">
                        {order.company}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                        {order.dispatchedDozens} / {order.orderedDozens} {language === 'ta' ? 'டஜன்' : 'doz'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Direct Insights Recommendation Callout */}
          <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold">
              <Sparkles size={15} />
              <span>{language === 'ta' ? 'ஆலோசனை நுண்ணறிவு தயார்' : 'Consulting Intelligence Ready'}</span>
            </div>
            <Link to="/insights" className="text-xs font-black text-emerald-600 hover:underline">
              {language === 'ta' ? 'பகுப்பாய்வு செய்க →' : 'Analyze →'}
            </Link>
          </div>
        </div>
      </div>

      {/* SECTION 3: COMPANY DEMAND LEADERBOARD & PRODUCTION PIPELINE */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Highest-Demand Wholesale Companies (2 Cols) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a] lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3 mb-3">
            <div>
              <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                {t('top_demand_title', 'Client Enterprise Demand & Fulfilment Leaderboard')}
              </h3>
              <p className="text-[11px] text-slate-400">
                {t('top_demand_sub', 'Ranked by total confirmed dozen volume')}
              </p>
            </div>
            <Link to="/companies" className="text-[11px] font-bold text-emerald-600 hover:underline">
              {language === 'ta' ? 'அனைத்து நிறுவனங்களும் →' : 'All 360° Profiles →'}
            </Link>
          </div>

          <div className="space-y-3">
            {(comp.topDemandCompanies || []).length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                {language === 'ta' ? 'ஆர்டர் தேவை எதுவும் இன்னும் பதிவாகவில்லை.' : 'No company order demand recorded yet.'}
              </p>
            ) : (
              (comp.topDemandCompanies || []).map((c, idx) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/companies/${c.id}`)}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 hover:border-emerald-500/40 cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500 font-bold text-xs">
                      #{idx + 1}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{c.name}</p>
                      <p className="text-[10px] text-slate-400">{c.code} · {c.orderCount} {language === 'ta' ? 'ஆர்டர்கள்' : 'order(s)'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono">
                    <div className="text-right">
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                        {c.orderedDozens} {language === 'ta' ? 'டஜன்' : 'doz'}
                      </span>
                      <span className="block text-[10px] text-slate-400">{language === 'ta' ? 'ஆர்டர்' : 'Ordered'}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] font-bold text-amber-500">
                        {c.pendingDozens} {language === 'ta' ? 'டஜன்' : 'doz'}
                      </span>
                      <span className="block text-[10px] text-slate-400">{language === 'ta' ? 'நிலுவை' : 'Pending'}</span>
                    </div>
                    <div className="w-20 bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${c.fulfillmentRate}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 w-8">{c.fulfillmentRate}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Stock Material Warnings Panel */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3 mb-3">
              <div>
                <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  {t('safety_stock_title', 'Inventory Safety Thresholds')}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {t('safety_stock_sub', 'Items below minimum stock')}
                </p>
              </div>
              <Link to="/inventory" className="text-[11px] font-bold text-emerald-600 hover:underline">
                {language === 'ta' ? 'கிடங்கு மேலாண்மை →' : 'Manage Stock →'}
              </Link>
            </div>

            <div className="space-y-2">
              {(inv.lowStockMaterials || []).length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  <CheckCircle2 size={24} className="mx-auto text-emerald-500 mb-1" />
                  {language === 'ta' ? 'அனைத்து மூலப்பொருட்களும் போதுமான அளவில் உள்ளன.' : 'All raw materials above minimum reserves.'}
                </div>
              ) : (
                (inv.lowStockMaterials || []).map((m) => (
                  <div
                    key={m.id}
                    onClick={() => navigate('/inventory')}
                    className="p-2.5 rounded-xl border border-rose-500/20 bg-rose-500/[0.04] hover:border-rose-500/40 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-800 dark:text-slate-100">{m.name}</span>
                      <span className="rounded bg-rose-500/15 text-rose-500 px-1.5 py-0.2 text-[9px] font-bold">
                        {language === 'ta' ? 'குறைவு' : 'LOW'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-1 text-[11px] text-slate-400">
                      <span>{language === 'ta' ? 'இருப்பில் உள்ளவை' : 'On-Hand'}: <strong className="text-rose-500">{m.onHand}</strong> {m.unit}</span>
                      <span>{language === 'ta' ? 'குறைந்தபட்ச தேவை' : 'Min Required'}: <strong>{m.minStock}</strong> {m.unit}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <Button
            variant="secondary"
            onClick={() => navigate('/receipts')}
            className="mt-4 w-full !py-2 text-xs"
          >
            <Plus size={14} />
            <span>{language === 'ta' ? 'சரக்கு வரவு பதிவு செய்க (GRN)' : 'Create Inward Material GRN'}</span>
          </Button>
        </div>
      </div>

      {/* SECTION 4: RECENT COMMERCIAL TRANSACTIONS LEDGER */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3 mb-4">
          <div>
            <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
              {t('recent_txns_title', 'Real-Time Stock Movement Ledger')}
            </h3>
            <p className="text-[11px] text-slate-400">
              {t('recent_txns_sub', 'Audit log of physical goods inward, workforce batch issues, and dispatch allocations.')}
            </p>
          </div>
          <Link to="/inventory" className="text-xs font-bold text-emerald-600 hover:underline">
            {language === 'ta' ? 'முழு பதிவேடு →' : 'View Complete Ledger →'}
          </Link>
        </div>

        <div className="table-wrap">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th>{language === 'ta' ? 'பரிவர்த்தனை எண்' : 'Txn Code'}</th>
                <th>{language === 'ta' ? 'மாற்ற வகை' : 'Movement Type'}</th>
                <th>{language === 'ta' ? 'மூலப்பொருள்' : 'Material / Asset'}</th>
                <th>{language === 'ta' ? 'அளவு' : 'Quantity'}</th>
                <th>{language === 'ta' ? 'மீதமுள்ள இருப்பு' : 'Stock After'}</th>
                <th>{language === 'ta' ? 'தேதி & நேரம்' : 'Date & Time'}</th>
              </tr>
            </thead>
            <tbody>
              {recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                    {language === 'ta' ? 'நடப்பு சுழற்சியில் பரிவர்த்தனைகள் எதுவும் இல்லை.' : 'No transactions recorded yet in current cycle.'}
                  </td>
                </tr>
              ) : (
                recentTransactions.map((tx) => (
                  <tr key={tx._id}>
                    <td className="px-4 py-2.5 font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                      {tx.txnNumber}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                          tx.type === 'receipt'
                            ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                            : tx.type === 'issue'
                            ? 'bg-blue-500/10 text-blue-500 border-blue-500/20'
                            : tx.type === 'damage'
                            ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                            : 'bg-slate-500/10 text-slate-500 border-slate-500/20'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {tx.material?.name || 'Raw Material'}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {tx.quantity} {tx.unit}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-mono text-slate-500">
                      {tx.onHandAfter} {tx.unit}
                    </td>
                    <td className="px-4 py-2.5 text-[11px] text-slate-400">
                      {new Date(tx.createdAt).toLocaleDateString('en-GB')} {new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
