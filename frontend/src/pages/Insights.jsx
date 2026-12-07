import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  AlertTriangle,
  AlertCircle,
  TrendingUp,
  Info,
  ArrowRight,
  Filter,
  RefreshCw,
  Layers,
  Building2,
  PackageOpen,
  DollarSign,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import api from '../api';
import { PageHeader, Badge, Button, Card, ErrorBanner } from '../components/UI';
import { errorMessage } from '../lib/format';
import { useTranslation } from '../context';

export default function Insights() {
  const { t, language } = useTranslation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  function loadInsights() {
    setLoading(true);
    api
      .get('/insights')
      .then((res) => setData(res.data))
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadInsights();
  }, []);

  const insights = data?.insights || [];

  const filteredInsights = insights.filter((i) => {
    if (severityFilter !== 'all' && i.severity !== severityFilter) return false;
    if (categoryFilter !== 'all' && i.category !== categoryFilter) return false;
    return true;
  });

  const categories = ['all', ...new Set(insights.map((i) => i.category))];

  return (
    <div className="space-y-6">
      <PageHeader
        title={language === 'ta' ? 'வணிக நுண்ணறிவு & ஆலோசனை பகுப்பாய்வு' : 'Consulting-Grade Business Insights'}
        subtitle={
          language === 'ta'
            ? 'உற்பத்தி, சரக்கு இருப்பு, வாடிக்கையாளர் தேவை மற்றும் நிதி நிலவரங்களை ஆய்வு செய்து தானாக உருவாக்கப்பட்ட ஆலோசனைகள்.'
            : 'Deterministic, rule-based operational intelligence designed to give the factory owner actionable decision support.'
        }
        breadcrumbs={[
          { label: 'Control Tower', link: '/dashboard' },
          { label: 'Business Insights' }
        ]}
        actions={
          <Button variant="secondary" onClick={loadInsights} disabled={loading}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>{language === 'ta' ? 'புதுப்பிக்க' : 'Re-Analyze Data'}</span>
          </Button>
        }
      />

      <ErrorBanner error={error} onClose={() => setError('')} />

      {/* Top Intelligence KPI Scorecard */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Insights Identified</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
              <Sparkles size={14} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white num-tabular">
            {data?.totalInsights ?? 0}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Across inventory, orders & finance</p>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-rose-500">Critical Interventions</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400">
              <AlertCircle size={14} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-rose-600 dark:text-rose-400 num-tabular">
            {data?.criticalCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Demanding immediate floor action</p>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-500">Operational Warnings</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
              <AlertTriangle size={14} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400 num-tabular">
            {data?.warningCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Lead times, balances & shortages</p>
        </div>

        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-500">Growth Opportunities</span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
              <TrendingUp size={14} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400 num-tabular">
            {data?.opportunityCount ?? 0}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">Efficiency yields & dominant SKUs</p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1.5">Severity:</span>
          {['all', 'critical', 'warning', 'opportunity'].map((s) => (
            <button
              key={s}
              onClick={() => setSeverityFilter(s)}
              className={`rounded-lg px-3 py-1 text-xs font-bold capitalize transition-all ${
                severityFilter === s
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Category:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="!py-1 !text-xs !w-auto !rounded-lg"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'all' ? 'All Operational Categories' : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Insights Stream */}
      {loading ? (
        <div className="py-20 text-center text-slate-400">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-teal-500 border-t-transparent" />
          <p className="mt-3 text-xs font-semibold">Running multi-dimensional audit algorithms…</p>
        </div>
      ) : filteredInsights.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center text-slate-400">
          <CheckCircle2 size={32} className="mx-auto text-emerald-500 mb-2" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No matching issues identified</p>
          <p className="text-xs text-slate-400 mt-1">All monitored business metrics are currently operating within nominal parameters.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredInsights.map((insight) => {
            const severityThemes = {
              critical: {
                border: 'border-rose-500/30 dark:border-rose-500/30',
                badge: 'bg-rose-500/15 text-rose-500 border-rose-500/25',
                bg: 'bg-gradient-to-r from-rose-500/[0.04] to-transparent',
                icon: AlertCircle,
                iconColor: 'text-rose-500'
              },
              warning: {
                border: 'border-amber-500/30 dark:border-amber-500/30',
                badge: 'bg-amber-500/15 text-amber-500 border-amber-500/25',
                bg: 'bg-gradient-to-r from-amber-500/[0.04] to-transparent',
                icon: AlertTriangle,
                iconColor: 'text-amber-500'
              },
              opportunity: {
                border: 'border-emerald-500/30 dark:border-emerald-500/30',
                badge: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
                bg: 'bg-gradient-to-r from-emerald-500/[0.04] to-transparent',
                icon: TrendingUp,
                iconColor: 'text-emerald-500'
              },
              info: {
                border: 'border-emerald-500/30 dark:border-emerald-500/30',
                badge: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
                bg: 'bg-gradient-to-r from-emerald-500/[0.04] to-transparent',
                icon: Info,
                iconColor: 'text-emerald-500'
              }
            };

            const theme = severityThemes[insight.severity] || severityThemes.info;
            const Icon = theme.icon;

            return (
              <div
                key={insight.id}
                className={`rounded-xl border ${theme.border} ${theme.bg} bg-white dark:bg-[#0f172a] p-5 shadow-sm transition-all hover:shadow-md`}
              >
                {/* Header Line */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-lg border ${theme.badge}`}>
                      <Icon size={13} className={theme.iconColor} />
                    </span>
                    <span className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border ${theme.badge}`}>
                      {insight.severity}
                    </span>
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {insight.category}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Period: {insight.periodAnalysed}
                  </span>
                </div>

                {/* Insight Content */}
                <div className="mt-3.5 space-y-3">
                  <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
                    {insight.title}
                  </h3>

                  {/* Consulting 6-Part Structure */}
                  <div className="grid gap-3.5 md:grid-cols-2 text-xs">
                    <div className="rounded-lg bg-slate-50/80 dark:bg-slate-900/60 p-3 border border-slate-200/60 dark:border-slate-800/60">
                      <p className="font-bold uppercase tracking-wider text-[10px] text-slate-500 mb-1">
                        1. Observation (What Happened)
                      </p>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {insight.whatHappened}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-50/80 dark:bg-slate-900/60 p-3 border border-slate-200/60 dark:border-slate-800/60">
                      <p className="font-bold uppercase tracking-wider text-[10px] text-slate-500 mb-1">
                        2. Strategic Impact (Why It Matters)
                      </p>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {insight.whyItMatters}
                      </p>
                    </div>
                  </div>

                  {/* Underlying Figures Bar */}
                  {insight.underlyingFigures && (
                    <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-100/50 dark:bg-slate-900/40 p-2.5 text-[11px]">
                      <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400">
                        Underlying Audit Figures:
                      </span>
                      {Object.entries(insight.underlyingFigures).map(([k, v]) => (
                        <span key={k} className="rounded bg-white dark:bg-slate-800 px-2 py-0.5 font-mono text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700">
                          <span className="text-slate-400 capitalize">{k.replace(/([A-Z])/g, ' $1')}:</span>{' '}
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">{String(v)}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Recommended Action & Action Button */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] p-3 text-xs">
                    <div className="flex items-start gap-2">
                      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] mt-0.5">
                        ✓
                      </div>
                      <div>
                        <span className="font-extrabold text-emerald-800 dark:text-emerald-300">Recommended Next Action: </span>
                        <span className="text-slate-700 dark:text-slate-300 font-medium">
                          {insight.recommendedAction}
                        </span>
                      </div>
                    </div>

                    {insight.link && (
                      <Button
                        variant="primary"
                        onClick={() => navigate(insight.link)}
                        className="shrink-0 !py-1.5 !px-3"
                      >
                        <span>Execute Action</span>
                        <ArrowRight size={13} />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
