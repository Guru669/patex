import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Clock,
  Factory,
  Layers,
  PackageCheck,
  PackageOpen,
  Plus,
  Scissors,
  Sparkles
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import api from '../api';
import { dateText, errorMessage } from '../lib/format';
import { formatDozenParts, piecesToDozens, round2 } from '../lib/calculations';
import { AnimatedList, BlurText, SplitText } from '../components/reactbits';
import {
  DateRangeFilter,
  EmptyState,
  StatCard,
  StatusBadge,
  type QuickPeriod
} from '../components/erp';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';

interface DashboardOutletContext {
  period?: QuickPeriod;
  setPeriod?: (p: QuickPeriod) => void;
}

const DEMO_DASHBOARD_DATA = {
  isDemo: true,
  erpSummary: {
    todaysProductionPieces: 420,
    todaysProductionDozens: 35,
    packedTodayPieces: 360,
    totalBundlesReceived: 48,
    totalFabricPiecesReceived: 2880,
    pendingStitchingPieces: 640,
    pendingStitchingDozens: 53.33,
    pendingPackingPieces: 310,
    pendingPackingDozens: 25.83,
    completedPieces: 1930,
    completedDozens: 160.83,
    totalPackedPieces: 1620,
    totalPackedDozens: 135,
    materialsList: [
      { id: 'd1', name: 'Dollar Cut Fabric – Men’s Trunks', category: 'fabric', unit: 'pieces', onHand: 950, minStock: 400, available: 640, lowStock: false },
      { id: 'd2', name: '32mm Woven Waistband Elastic', category: 'elastic', unit: 'rolls', onHand: 18, minStock: 25, available: 18, lowStock: true },
      { id: 'd3', name: 'Dollar Brand Size Labels (M/L/XL)', category: 'labels', unit: 'pieces', onHand: 3400, minStock: 1000, available: 3400, lowStock: false },
      { id: 'd4', name: '10-Piece Inner Poly Bags', category: 'packing', unit: 'packets', onHand: 220, minStock: 150, available: 220, lowStock: false }
    ],
    recentActivities: [
      { id: 'a1', type: 'receipt', title: 'Received RCV-0042 (Dollar Cutting)', subtitle: '12 bundles · 720 cut trunks pieces', date: new Date().toISOString(), status: 'confirmed' },
      { id: 'a2', type: 'stitching', title: 'Stitching STB-0108 (Karthik Unit)', subtitle: '240 / 240 pcs completed (20.0 dz)', date: new Date(Date.now() - 3600000).toISOString(), status: 'completed' },
      { id: 'a3', type: 'packing', title: 'Packing PKG-0076 (10-pc units)', subtitle: '300 pcs (25.0 dz) · 30 packets', date: new Date(Date.now() - 7200000).toISOString(), status: 'unpaid' },
      { id: 'a4', type: 'payment', title: 'Payment PAY-0051 (Stitching)', subtitle: '₹4,200 · Karthik Unit', date: new Date(Date.now() - 10800000).toISOString(), status: 'stitching' }
    ]
  },
  stockMovementData: [
    { date: 'Day 1', label: 'Mon', inward: 480, stitched: 320, packed: 280 },
    { date: 'Day 2', label: 'Tue', inward: 360, stitched: 410, packed: 350 },
    { date: 'Day 3', label: 'Wed', inward: 600, stitched: 460, packed: 390 },
    { date: 'Day 4', label: 'Thu', inward: 240, stitched: 390, packed: 420 },
    { date: 'Day 5', label: 'Fri', inward: 720, stitched: 510, packed: 460 },
    { date: 'Day 6', label: 'Sat', inward: 480, stitched: 420, packed: 360 }
  ],
  inventoryIntelligence: {
    lowStockMaterials: [
      { id: 'd2', name: '32mm Woven Waistband Elastic', category: 'elastic', onHand: 18, minStock: 25, unit: 'rolls', shortage: 7 }
    ]
  },
  upcomingDeadlines: []
};

export default function Dashboard() {
  const navigate = useNavigate();
  const outlet = useOutletContext<DashboardOutletContext>() || {};
  const [localPeriod, setLocalPeriod] = useState<QuickPeriod>('all');
  const period = outlet.period ?? localPeriod;
  const setPeriod = outlet.setPeriod ?? setLocalPeriod;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [demoPreview, setDemoPreview] = useState(false);

  const loadDashboard = async (p: QuickPeriod) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard', { params: { period: p } });
      setData(res.data);
    } catch (err) {
      setError(errorMessage(err, 'Unable to load dashboard summary'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard(period);
  }, [period]);

  const isDatabaseEmpty = useMemo(() => {
    if (!data) return false;
    const s = data.erpSummary || {};
    return (
      (s.totalBundlesReceived || 0) === 0 &&
      (s.completedPieces || 0) === 0 &&
      (s.totalPackedPieces || 0) === 0 &&
      (s.materialsList || []).length === 0
    );
  }, [data]);

  const activeData = demoPreview ? DEMO_DASHBOARD_DATA : data;
  const summary = activeData?.erpSummary || {};
  const lowStock = activeData?.inventoryIntelligence?.lowStockMaterials || [];
  const movementData = activeData?.stockMovementData || [];
  const activities = summary.recentActivities || [];
  const materials = summary.materialsList || [];

  const quickActions = [
    {
      label: 'Receive Bundle',
      sub: 'From Dollar Cutting',
      icon: PackageOpen,
      onClick: () => navigate('/materials?action=receive'),
      variant: 'primary' as const
    },
    {
      label: 'Add Material',
      sub: 'Elastic, Labels, Poly',
      icon: Layers,
      onClick: () => navigate('/materials?action=add'),
      variant: 'navy' as const
    },
    {
      label: 'New Production Entry',
      sub: 'Allocate Cut Pieces',
      icon: Factory,
      onClick: () => navigate('/production?action=new'),
      variant: 'outline' as const
    },
    {
      label: 'Add Stitching Entry',
      sub: 'Worker Output & Rate',
      icon: Scissors,
      onClick: () => navigate('/stitching?action=new'),
      variant: 'outline' as const
    },
    {
      label: 'Add Packing Entry',
      sub: '10 Pcs / Unit Billing',
      icon: PackageCheck,
      onClick: () => navigate('/packing?action=new'),
      variant: 'outline' as const
    }
  ];

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <SplitText
              text="PATEX Operations Command"
              as="h2"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
            />
            {demoPreview && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#FDCEAC] bg-[#FFF3EA] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#C25711]">
                <Sparkles size={11} /> Demo Preview
              </span>
            )}
          </div>
          <BlurText
            text="Men’s innerwear trunks manufacturing & packing workflow — cut fabric bundles received from Dollar."
            className="mt-0.5 text-xs text-slate-500 dark:text-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <DateRangeFilter period={period} onPeriodChange={setPeriod} mode="presets" />
          {(isDatabaseEmpty || demoPreview) && (
            <Button
              variant={demoPreview ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setDemoPreview((v) => !v)}
            >
              <Sparkles size={13} />
              <span>{demoPreview ? 'Exit Demo Preview' : 'Preview Sample Data'}</span>
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {demoPreview && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FDCEAC] bg-[#FFF5EE] px-4 py-2.5 text-xs text-[#9A420C]">
          <span>
            <strong>Demo Preview Mode:</strong> Showing sample numbers for layout inspection only. Disable preview to enter real Dollar bundle & production records.
          </span>
          <button
            type="button"
            onClick={() => setDemoPreview(false)}
            className="font-bold underline hover:text-[#142235]"
          >
            Return to Live Data
          </button>
        </div>
      )}

      {/* Quick Actions Strip */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Quick Actions
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {quickActions.map((act) => (
              <Button
                key={act.label}
                variant={act.variant}
                size="sm"
                onClick={act.onClick}
                className="h-auto py-1.5 px-3"
              >
                <act.icon size={14} />
                <span>{act.label}</span>
              </Button>
            ))}
          </div>
        </div>
      </Card>

      {/* 6 Primary KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          title="Today's Production"
          numericValue={summary.todaysProductionPieces || 0}
          suffix=" pcs"
          subvalue={`${round2(piecesToDozens(summary.todaysProductionPieces || 0))} dz stitched today`}
          icon={Factory}
          tone="orange"
          trend="up"
          trendLabel={`${summary.packedTodayPieces || 0} pcs packed today`}
          onClick={() => navigate('/production')}
        />
        <StatCard
          title="Bundles Received"
          numericValue={summary.totalBundlesReceived || 0}
          subvalue={`${(summary.totalFabricPiecesReceived || 0).toLocaleString()} cut pieces`}
          icon={Boxes}
          tone="navy"
          badge="Dollar"
          trendLabel="Cut fabric inward"
          onClick={() => navigate('/materials')}
        />
        <StatCard
          title="Pending Stitching"
          numericValue={summary.pendingStitchingPieces || 0}
          suffix=" pcs"
          subvalue={formatDozenParts(summary.pendingStitchingPieces || 0)}
          icon={Scissors}
          tone="amber"
          trend={(summary.pendingStitchingPieces || 0) > 0 ? 'alert' : 'up'}
          trendLabel="Issued to stitchers"
          onClick={() => navigate('/stitching')}
        />
        <StatCard
          title="Pending Packing"
          numericValue={summary.pendingPackingPieces || 0}
          suffix=" pcs"
          subvalue={formatDozenParts(summary.pendingPackingPieces || 0)}
          icon={Clock}
          tone="blue"
          trendLabel="Stitched, awaiting pack"
          onClick={() => navigate('/packing')}
        />
        <StatCard
          title="Completed Dozen"
          numericValue={round2(summary.completedDozens || 0)}
          decimals={1}
          suffix=" dz"
          subvalue={`${(summary.completedPieces || 0).toLocaleString()} stitched pcs`}
          icon={CheckCircle2}
          tone="green"
          trend="up"
          trendLabel="Total stitched output"
          onClick={() => navigate('/stitching')}
        />
        <StatCard
          title="Total Packed Pieces"
          numericValue={summary.totalPackedPieces || 0}
          subvalue={`${round2(summary.totalPackedDozens || 0)} dz · ${round2((summary.totalPackedPieces || 0) / 10)} pack units`}
          icon={PackageCheck}
          tone="orange"
          trendLabel="10 pcs = 1 pack unit"
          onClick={() => navigate('/packing')}
        />
      </div>

      {/* Main Analytics + Material Stock + Recent Activity */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Production Trend Chart (7 cols) */}
        <Card className="xl:col-span-7 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Production & Packing Trend</CardTitle>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Daily trunks flow: cut pieces received vs stitched vs packed
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/reports')}>
              <span>Full Reports</span>
              <ArrowRight size={13} />
            </Button>
          </CardHeader>
          <CardContent className="flex-1 pt-2">
            {loading && !activeData ? (
              <div className="flex h-64 items-center justify-center text-xs text-slate-400">
                Loading production chart…
              </div>
            ) : movementData.length === 0 ? (
              <EmptyState
                title="No production timeline yet"
                description="Record Dollar bundle receipts, stitching returns, and packing batches to view daily trends."
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={movementData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="patexInward" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#142235" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#142235" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="patexStitched" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#E67E35" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#E67E35" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="patexPacked" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16A34A" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#142235',
                        borderColor: '#223650',
                        borderRadius: '8px',
                        color: '#fff',
                        fontSize: '12px'
                      }}
                    />
                    <Area type="monotone" dataKey="inward" name="Bundles Inward (pcs)" stroke="#142235" strokeWidth={2} fill="url(#patexInward)" />
                    <Area type="monotone" dataKey="stitched" name="Stitched (pcs)" stroke="#E67E35" strokeWidth={2.2} fill="url(#patexStitched)" />
                    <Area type="monotone" dataKey="packed" name="Packed (pcs)" stroke="#16A34A" strokeWidth={2} fill="url(#patexPacked)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Material Stock Status (5 cols) */}
        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Material Stock Status</CardTitle>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Dollar cut fabric, elastic, labels & packing consumables
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/materials')}>
              <Plus size={13} />
              <span>Manage</span>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {lowStock.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertTriangle size={15} className="shrink-0 text-[#E67E35] mt-0.5" />
                <div>
                  <p className="font-bold">{lowStock.length} material(s) below minimum stock</p>
                  <p className="text-[11px] opacity-85">
                    {lowStock.map((m: any) => `${m.name} (${m.onHand}/${m.minStock} ${m.unit})`).join(', ')}
                  </p>
                </div>
              </div>
            )}

            {materials.length === 0 ? (
              <EmptyState
                title="No materials added yet"
                description="Add Dollar cut fabric, elastic, and label stock to monitor balances."
                action={
                  <Button size="sm" onClick={() => navigate('/materials?action=add')}>
                    <Plus size={13} /> Add Material
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {materials.map((m: any) => {
                  const pct = m.minStock > 0 ? Math.min(100, Math.round((m.onHand / (m.minStock * 2)) * 100)) : 100;
                  return (
                    <div key={m.id || m._id} className="py-2.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                            {m.name}
                          </p>
                          <p className="text-[10px] uppercase tracking-wider text-slate-400">
                            {m.category} · Min: {m.minStock} {m.unit}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-xs font-bold text-slate-900 dark:text-white num-tabular">
                            {Number(m.available ?? m.onHand).toLocaleString()} {m.unit}
                          </p>
                          {m.lowStock ? (
                            <StatusBadge status="low" label="Low Stock" />
                          ) : (
                            <span className="text-[10px] font-medium text-emerald-600">Available</span>
                          )}
                        </div>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${m.lowStock ? 'bg-[#E67E35]' : 'bg-[#142235] dark:bg-emerald-500'}`}
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Recent Activity + Upcoming / Pipeline */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-[#E67E35]" />
              <CardTitle>Recent Manufacturing Activity</CardTitle>
            </div>
            <span className="text-[11px] font-medium text-slate-400">Live floor & ledger events</span>
          </CardHeader>
          <CardContent>
            <AnimatedList
              items={activities}
              keyExtractor={(item: any) => item.id}
              empty={
                <EmptyState
                  title="No recent activities"
                  description="Start by receiving a Dollar fabric bundle or creating a trunks order."
                />
              }
              renderItem={(item: any) => (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-[#F7F8FA] px-3.5 py-2.5 dark:border-slate-800 dark:bg-[#0E1826]">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={item.status} />
                    <span className="hidden sm:inline text-[10px] text-slate-400">{dateText(item.date)}</span>
                  </div>
                </div>
              )}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList size={16} className="text-[#142235] dark:text-[#E67E35]" />
              <CardTitle>Order Pipeline & Deadlines</CardTitle>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/orders')}>
              <span>All Orders</span>
              <ArrowRight size={13} />
            </Button>
          </CardHeader>
          <CardContent>
            {activeData?.upcomingDeadlines?.length ? (
              <div className="space-y-2.5">
                {activeData.upcomingDeadlines.map((d: any) => (
                  <div
                    key={d.id}
                    onClick={() => navigate(`/orders/${d.id}`)}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2.5 hover:border-[#E67E35]/50 cursor-pointer dark:border-slate-800"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {d.orderNumber} · {d.company}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Due {dateText(d.deliveryDate)} · {round2(d.orderedDozens)} dz
                      </p>
                    </div>
                    <StatusBadge
                      status={d.isOverdue ? 'overdue' : d.status}
                      label={d.isOverdue ? 'Overdue' : d.status}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No pending delivery deadlines"
                description="Active trunks orders with delivery dates appear here automatically."
                action={
                  <Button size="sm" variant="outline" onClick={() => navigate('/orders')}>
                    View Orders
                  </Button>
                }
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
