import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar
} from 'recharts';
import {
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
  Users,
  Plus
} from 'lucide-react';
import api from '../api';
import { useTranslation } from '../context';
import { StatCard, ErrorBanner, Button, Badge, Card } from '../components/UI';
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
  const wrk = data?.workerIntelligence || {};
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

  // Calculate Stitching vs Packing progress percentages
  const stitchingDozens = ord.stitchingDozens || ord.completedStitchingDozens || 0;
  const packingDozens = ord.packingDozens || ord.completedPackingDozens || 0;
  const totalTargetDozens = Math.max(1, ord.orderedDozens || ord.pendingDozens || 100);
  const stitchingProgress = Math.min(100, Math.round((stitchingDozens / totalTargetDozens) * 100));
  const packingProgress = Math.min(100, Math.round((packingDozens / totalTargetDozens) * 100));

  return (
    <div className="space-y-5">
      {/* Top Welcome & Business Period Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-saas-card dark:border-[#252D3A] dark:bg-[#171D28]">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-[#FF7134] animate-pulse" />
            <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-[#F5F7FA]">
              {t('dash_title', 'Executive Operations Dashboard')}
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-[#929BAC] mt-0.5">
            {t('dash_subtitle', 'Real-time production pipeline, physical inventory, workforce metrics, and financial flow.')}
          </p>
        </div>

        {/* Date Period Filter Pills */}
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-[#10141D] p-1 border border-slate-200 dark:border-[#252D3A] self-start sm:self-auto">
          {periodOptions.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-all ${
                period === p.id
                  ? 'bg-[#FF7134] text-white shadow-sm'
                  : 'text-slate-600 dark:text-[#929BAC] hover:text-slate-900 dark:hover:text-[#F5F7FA]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* SECTION 1: 6 CORE SAAS EXECUTIVE KPI CARDS */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {/* KPI 1: Total Active Orders */}
        <StatCard
          title={t('active_orders', 'Total Active Orders')}
          value={`${ord.activeOrders || ord.totalActiveOrders || 0}`}
          subvalue={`${ord.orderedDozens || 0} ${language === 'ta' ? 'மொத்த டஜன்கள்' : 'total doz ordered'}`}
          icon={ClipboardList}
          tone="orange"
          trend="up"
          trendLabel={`${ord.pendingOrders || 0} ${language === 'ta' ? 'நிலுவை ஆர்டர்கள்' : 'pending delivery'}`}
          onClick={() => navigate('/orders')}
        />

        {/* KPI 2: Material Stock */}
        <StatCard
          title={t('material_stock', 'Material Stock')}
          value={`${Number(inv.currentPhysicalPieces || 0).toLocaleString()} pcs`}
          subvalue={`${(Number(inv.currentPhysicalPieces || 0) / 12).toFixed(1)} ${language === 'ta' ? 'டஜன் இருப்பு' : 'dozens on-hand'}`}
          icon={Warehouse}
          tone="emerald"
          trend="up"
          trendLabel={`${inv.lowStockCount || 0} ${language === 'ta' ? 'குறைந்த இருப்பு எச்சரிக்கை' : 'below threshold'}`}
          onClick={() => navigate('/inventory')}
        />

        {/* KPI 3: Stitching Completed */}
        <StatCard
          title={t('stitching_completed', 'Stitching Completed')}
          value={`${stitchingDozens} ${language === 'ta' ? 'டஜன்' : 'doz'}`}
          subvalue={`${(stitchingDozens * 12).toLocaleString()} ${language === 'ta' ? 'துண்டுகள் தைக்கப்பட்டது' : 'pieces stitched'}`}
          icon={Scissors}
          tone="emerald"
          trend="up"
          trendLabel={`${language === 'ta' ? 'தையல் சதவீதம்' : 'Completion'}: ${stitchingProgress}%`}
          onClick={() => navigate('/stitching')}
        />

        {/* KPI 4: Packing Completed */}
        <StatCard
          title={t('packing_completed', 'Packing Completed')}
          value={`${packingDozens} ${language === 'ta' ? 'டஜன்' : 'doz'}`}
          subvalue={`${Math.round((packingDozens * 12) / 10).toLocaleString()} ${language === 'ta' ? '10-துண்டு பாக்கெட்டுகள்' : '10-pc packets'}`}
          icon={Boxes}
          tone="blue"
          trend="up"
          trendLabel={`${language === 'ta' ? 'பேக்கிங் சதவீதம்' : 'Completion'}: ${packingProgress}%`}
          onClick={() => navigate('/packing')}
        />

        {/* KPI 5: Pending Production */}
        <StatCard
          title={t('pending_production', 'Pending Production')}
          value={`${ord.pendingDozens || 0} ${language === 'ta' ? 'டஜன்' : 'doz'}`}
          subvalue={`${Number(ord.pendingPieces || 0).toLocaleString()} ${language === 'ta' ? 'துண்டுகள் நிலுவை' : 'pieces remaining'}`}
          icon={Package}
          tone="amber"
          trend={Number(ord.overdueOrders || 0) > 0 ? 'alert' : 'up'}
          trendLabel={`${ord.overdueOrders || 0} ${language === 'ta' ? 'காலக்கெடு கடந்தது' : 'overdue'}`}
          onClick={() => navigate('/orders')}
        />

        {/* KPI 6: Active Workers */}
        <StatCard
          title={t('active_workers', 'Active Workers')}
          value={`${wrk.activeWorkersCount || wrk.totalWorkers || data?.activeWorkersCount || 0}`}
          subvalue={`${money(fin.supplierOutstanding || 0)} ${language === 'ta' ? 'கூலி நிலுவை' : 'wages due'}`}
          icon={Users}
          tone="teal"
          trend="up"
          trendLabel={`${language === 'ta' ? 'தையல் தொழிலாளர்கள்' : 'Stitching Team'}`}
          onClick={() => navigate('/workers')}
        />
      </div>

      {/* SECTION 2: STITCHING VS PACKING PROGRESS & DAILY/WEEKLY TREND CHARTS */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Production Trend & Movement Chart (2 Cols) */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-saas-card dark:border-[#252D3A] dark:bg-[#171D28] lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-[#252D3A] pb-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">
                  {t('flow_chart_title', 'Daily & Weekly Material Inward vs Outward Trend')}
                </h3>
                <span className="rounded bg-[#28C78A]/10 px-2 py-0.5 text-[9px] font-bold text-[#28C78A] border border-[#28C78A]/20">
                  {language === 'ta' ? 'நேரலை தணிக்கை' : 'Live Data'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-[#929BAC] mt-0.5">
                {t('flow_chart_sub', 'Chronological comparison of raw bundles received vs finished cartons dispatched.')}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5 text-[#28C78A]">
                <span className="h-2 w-2 rounded-full bg-[#28C78A]" />
                {t('inward_pcs', 'Inward (Pcs)')}
              </span>
              <span className="flex items-center gap-1.5 text-sky-500">
                <span className="h-2 w-2 rounded-full bg-sky-500" />
                {t('outward_pcs', 'Dispatched (Pcs)')}
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stockMovementData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="inwardGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#28C78A" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#28C78A" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="outwardGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#252D3A" opacity={0.5} />
                <XAxis dataKey="label" stroke="#929BAC" fontSize={11} tickLine={false} />
                <YAxis stroke="#929BAC" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#10141D',
                    borderColor: '#252D3A',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                    color: '#F5F7FA'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="inward"
                  name={language === 'ta' ? 'துணி வரவு (துண்டுகள்)' : 'Inward Material (Pcs)'}
                  stroke="#28C78A"
                  strokeWidth={2}
                  fill="url(#inwardGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="outward"
                  name={language === 'ta' ? 'அனுப்பப்பட்ட ஆடைகள்' : 'Outward Dispatched (Pcs)'}
                  stroke="#38bdf8"
                  strokeWidth={2}
                  fill="url(#outwardGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stitching vs Packing Progress Breakdown (1 Col) */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-saas-card dark:border-[#252D3A] dark:bg-[#171D28] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#252D3A] pb-3 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">
                  {t('manufacturing_progress', 'Stitching vs Packing Progress')}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#929BAC]">
                  {t('manufacturing_sub', 'Production pipeline completion')}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[#FF7134]">
                {totalTargetDozens} doz target
              </span>
            </div>

            <div className="space-y-4 my-2">
              {/* Stitching Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-800 dark:text-[#F5F7FA]">
                    <Scissors size={14} className="text-[#FF7134]" />
                    {language === 'ta' ? 'தையல் நிலை' : 'Stitching Completed'}
                  </span>
                  <span className="font-mono text-[#28C78A]">{stitchingDozens} / {totalTargetDozens} doz ({stitchingProgress}%)</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-[#10141D] rounded-full h-2.5 overflow-hidden border border-slate-200/60 dark:border-[#252D3A]">
                  <div
                    className="bg-[#28C78A] h-full rounded-full transition-all duration-500"
                    style={{ width: `${stitchingProgress}%` }}
                  />
                </div>
              </div>

              {/* Packing Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-800 dark:text-[#F5F7FA]">
                    <Boxes size={14} className="text-sky-500" />
                    {language === 'ta' ? 'பேக்கிங் நிலை' : 'Packing Completed'}
                  </span>
                  <span className="font-mono text-sky-400">{packingDozens} / {totalTargetDozens} doz ({packingProgress}%)</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-[#10141D] rounded-full h-2.5 overflow-hidden border border-slate-200/60 dark:border-[#252D3A]">
                  <div
                    className="bg-sky-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${packingProgress}%` }}
                  />
                </div>
              </div>

              {/* Dispatched Goods Bar */}
              <div>
                <div className="flex items-center justify-between text-xs font-semibold mb-1">
                  <span className="flex items-center gap-1.5 text-slate-800 dark:text-[#F5F7FA]">
                    <Truck size={14} className="text-[#FF7134]" />
                    {language === 'ta' ? 'சரக்கு அனுப்புதல்' : 'Outbound Dispatched'}
                  </span>
                  <span className="font-mono text-[#FF7134]">{ord.dispatchedDozens || 0} doz</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-[#10141D] rounded-full h-2.5 overflow-hidden border border-slate-200/60 dark:border-[#252D3A]">
                  <div
                    className="bg-[#FF7134] h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.round(((ord.dispatchedDozens || 0) / totalTargetDozens) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-[#FF7134]/20 bg-[#FF7134]/10 p-3 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#FF7134] font-semibold">
              <Sparkles size={15} />
              <span>{language === 'ta' ? 'உற்பத்தி நுண்ணறிவு தயார்' : 'Production Insights Ready'}</span>
            </div>
            <Link to="/reports" className="text-xs font-bold text-[#FF7134] hover:underline">
              {language === 'ta' ? 'அறிக்கைகள் →' : 'View Reports →'}
            </Link>
          </div>
        </div>
      </div>

      {/* SECTION 3: RECENT PRODUCTION ORDERS & CRITICAL DEADLINES */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Recent Production Orders (2 Cols) */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-saas-card dark:border-[#252D3A] dark:bg-[#171D28] lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#252D3A] pb-3 mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">
                {t('recent_orders_title', 'Recent Production Orders')}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-[#929BAC]">
                {t('recent_orders_sub', 'Live wholesale trunk orders in pipeline')}
              </p>
            </div>
            <Link to="/orders" className="text-xs font-bold text-[#FF7134] hover:underline">
              {language === 'ta' ? 'அனைத்து ஆர்டர்களும் →' : 'View All Orders →'}
            </Link>
          </div>

          <div className="space-y-2.5">
            {(comp.topDemandCompanies || []).length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                {language === 'ta' ? 'ஆர்டர்கள் எதுவும் இன்னும் பதிவாகவில்லை.' : 'No active orders recorded.'}
              </p>
            ) : (
              (comp.topDemandCompanies || []).map((c, idx) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/companies/${c.id}`)}
                  className="p-3 rounded-lg border border-slate-100 dark:border-[#252D3A] bg-slate-50/60 dark:bg-[#10141D]/60 hover:border-[#FF7134]/40 cursor-pointer transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF7134]/10 text-[#FF7134] font-bold text-xs border border-[#FF7134]/20">
                      #{idx + 1}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-[#F5F7FA]">{c.name}</p>
                      <p className="text-[10px] text-slate-400 dark:text-[#929BAC]">{c.code} · {c.orderCount} {language === 'ta' ? 'ஆர்டர்கள்' : 'order(s)'}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-mono">
                    <div className="text-right">
                      <span className="text-[11px] font-bold text-slate-800 dark:text-[#F5F7FA]">
                        {c.orderedDozens} {language === 'ta' ? 'டஜன்' : 'doz'}
                      </span>
                      <span className="block text-[10px] text-slate-400 dark:text-[#929BAC]">{language === 'ta' ? 'ஆர்டர்' : 'Ordered'}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] font-bold text-[#FF965E]">
                        {c.pendingDozens} {language === 'ta' ? 'டஜன்' : 'doz'}
                      </span>
                      <span className="block text-[10px] text-slate-400 dark:text-[#929BAC]">{language === 'ta' ? 'நிலுவை' : 'Pending'}</span>
                    </div>
                    <div className="w-20 bg-slate-200 dark:bg-[#252D3A] rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-[#28C78A] h-full rounded-full transition-all duration-500"
                        style={{ width: `${c.fulfillmentRate}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-[#929BAC] w-8">{c.fulfillmentRate}%</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Critical Order Deadlines (1 Col) */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-saas-card dark:border-[#252D3A] dark:bg-[#171D28] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#252D3A] pb-3 mb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">
                  {t('deadlines_title', 'Delivery Deadlines')}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-[#929BAC]">
                  {t('deadlines_sub', 'Critical dispatch commitments')}
                </p>
              </div>
              <Link to="/orders" className="text-xs font-bold text-[#FF7134] hover:underline">
                {language === 'ta' ? 'அனைத்தும் →' : 'View All →'}
              </Link>
            </div>

            <div className="space-y-2">
              {upcomingDeadlines.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  <CheckCircle2 size={24} className="mx-auto text-[#28C78A] mb-1" />
                  {language === 'ta' ? 'அவசர டெலிவரி தேதிகள் ஏதும் இல்லை.' : 'No pending delivery deadlines.'}
                </div>
              ) : (
                upcomingDeadlines.map((order) => (
                  <div
                    key={order.id}
                    onClick={() => navigate(`/orders/${order.id}`)}
                    className="p-2.5 rounded-lg border border-slate-100 dark:border-[#252D3A] bg-slate-50/60 dark:bg-[#10141D]/60 hover:border-[#FF7134]/40 cursor-pointer transition-all"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono text-xs font-bold text-[#FF7134]">
                        {order.orderNumber}
                      </span>
                      {order.isOverdue ? (
                        <span className="rounded bg-rose-500/15 text-rose-500 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-rose-500/25">
                          OVERDUE
                        </span>
                      ) : order.isDueToday ? (
                        <span className="rounded bg-[#F5B942]/15 text-[#F5B942] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border border-[#F5B942]/25">
                          DUE TODAY
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 dark:text-[#929BAC]">
                          {new Date(order.deliveryDate).toLocaleDateString('en-GB')}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800 dark:text-[#F5F7FA] truncate max-w-[130px]">
                        {order.company}
                      </span>
                      <span className="text-slate-500 dark:text-[#929BAC] font-mono text-[11px]">
                        {order.dispatchedDozens} / {order.orderedDozens} doz
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <Button
            variant="secondary"
            onClick={() => navigate('/receipts')}
            className="mt-3 w-full !py-2 text-xs"
          >
            <Plus size={14} />
            <span>{language === 'ta' ? 'சரக்கு வரவு பதிவு செய்க (GRN)' : 'Record Goods Receipt (GRN)'}</span>
          </Button>
        </div>
      </div>

      {/* SECTION 4: REAL-TIME MOVEMENT & BUSINESS ACTIVITY LEDGER */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-saas-card dark:border-[#252D3A] dark:bg-[#171D28]">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-[#252D3A] pb-3 mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-[#F5F7FA]">
              {t('recent_txns_title', 'Real-Time Stock & Production Activity Ledger')}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-[#929BAC]">
              {t('recent_txns_sub', 'Audit log of raw bundle receipts, stitching issues, and finished dispatches.')}
            </p>
          </div>
          <Link to="/inventory" className="text-xs font-bold text-[#FF7134] hover:underline">
            {language === 'ta' ? 'முழு பதிவேடு →' : 'View Full Ledger →'}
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
                    {language === 'ta' ? 'நடப்பு சுழற்சியில் பரிவர்த்தனைகள் எதுவும் இல்லை.' : 'No recent transactions recorded.'}
                  </td>
                </tr>
              ) : (
                recentTransactions.map((tx) => (
                  <tr key={tx._id}>
                    <td className="px-4 py-2.5 font-mono text-xs font-bold text-[#FF7134]">
                      {tx.txnNumber}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                          tx.type === 'receipt'
                            ? 'bg-[#28C78A]/10 text-[#28C78A] border-[#28C78A]/20'
                            : tx.type === 'issue'
                            ? 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                            : tx.type === 'damage'
                            ? 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                            : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-[#F5F7FA]">
                      {tx.material?.name || 'Raw Material'}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-mono font-bold text-[#28C78A]">
                      {tx.quantity} {tx.unit}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-mono text-slate-500 dark:text-[#929BAC]">
                      {tx.onHandAfter} {tx.unit}
                    </td>
                    <td className="px-4 py-2.5 text-[11px] text-slate-400 dark:text-[#929BAC]">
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
