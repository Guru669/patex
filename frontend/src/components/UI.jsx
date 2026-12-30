import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Info,
  FileSpreadsheet,
  Printer,
  ChevronDown,
  ChevronUp,
  X,
  ExternalLink,
  Layers,
  ClipboardList,
  PackageOpen,
  PackageCheck,
  Scissors,
  Factory,
  Users,
  BarChart3,
  Settings,
  Truck,
  Wallet
} from 'lucide-react';
import { useTranslation } from '../context';

export function Button({ children, variant = 'primary', className = '', ...props }) {
  const styles = {
    primary:
      'bg-[#FF7134] text-white hover:bg-[#E0581E] active:scale-[0.99] border border-[#FF7134]/30 shadow-sm font-semibold',
    navy:
      'bg-[#10141D] text-white hover:bg-[#171D28] active:scale-[0.99] border border-[#252D3A]',
    secondary:
      'bg-slate-100/90 hover:bg-slate-200/90 text-slate-800 dark:bg-[#252D3A]/70 dark:hover:bg-[#252D3A] dark:text-[#F5F7FA] border border-slate-200 dark:border-[#252D3A] active:scale-[0.99]',
    danger:
      'bg-rose-500 text-white hover:bg-rose-600 active:scale-[0.99] border border-rose-600/30',
    ghost:
      'text-[#FF7134] hover:bg-[#FF7134]/10 dark:text-[#FF965E] dark:hover:bg-[#FF7134]/15 active:scale-[0.99]',
    outline:
      'border border-slate-200 dark:border-[#252D3A] text-slate-700 dark:text-[#F5F7FA] hover:bg-slate-50 dark:hover:bg-[#171D28]'
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 ${styles[variant] || styles.primary} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = '', hover = false, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border border-slate-200/80 bg-white p-4 shadow-saas-card transition-all duration-150 dark:border-[#252D3A] dark:bg-[#171D28] ${
        hover || onClick ? 'hover:border-[#FF7134]/40 dark:hover:border-[#FF7134]/40 cursor-pointer' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, breadcrumbs }) {
  return (
    <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {breadcrumbs && (
          <nav className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-slate-400 dark:text-[#929BAC]">
            {breadcrumbs.map((crumb, idx) => (
              <span key={idx} className="flex items-center gap-1.5">
                {idx > 0 && <span className="text-slate-300 dark:text-[#252D3A]">/</span>}
                {crumb.link ? (
                  <a href={crumb.link} className="hover:text-slate-700 dark:hover:text-[#F5F7FA] transition-colors">
                    {crumb.label}
                  </a>
                ) : (
                  <span className="text-slate-700 dark:text-[#F5F7FA] font-semibold">{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-[#F5F7FA]">
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500 dark:text-[#929BAC] leading-relaxed">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{actions}</div>
    </div>
  );
}

export function Badge({ children, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-600 dark:bg-[#252D3A]/80 dark:text-[#929BAC] border-slate-200 dark:border-[#252D3A]',
    orange: 'bg-[#FF7134]/10 text-[#FF7134] dark:bg-[#FF7134]/15 dark:text-[#FF965E] border-[#FF7134]/20',
    navy: 'bg-slate-100 text-slate-800 dark:bg-[#252D3A] dark:text-[#F5F7FA] border-slate-200 dark:border-[#252D3A]',
    emerald: 'bg-[#28C78A]/10 text-[#28C78A] dark:bg-[#28C78A]/15 dark:text-[#28C78A] border-[#28C78A]/20',
    teal: 'bg-[#28C78A]/10 text-[#28C78A] dark:bg-[#28C78A]/15 dark:text-[#28C78A] border-[#28C78A]/20',
    amber: 'bg-[#F5B942]/10 text-[#F5B942] dark:bg-[#F5B942]/15 dark:text-[#F5B942] border-[#F5B942]/20',
    green: 'bg-[#28C78A]/10 text-[#28C78A] dark:bg-[#28C78A]/15 dark:text-[#28C78A] border-[#28C78A]/20',
    red: 'bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400 border-rose-500/20',
    cyan: 'bg-sky-500/10 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400 border-sky-500/20',
    purple: 'bg-purple-500/10 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400 border-purple-500/20'
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider border ${tones[tone] || tones.slate}`}>
      {children}
    </span>
  );
}

export function statusTone(status) {
  if (status === 'Completed' || status === 'paid' || status === 'active' || status === 'confirmed') return 'green';
  if (status === 'Cancelled' || status === 'inactive' || status === 'unpaid') return 'red';
  if (String(status).includes('Partial') || status === 'partial' || status === 'Draft') return 'amber';
  return 'orange';
}

export function StatCard({
  title,
  value,
  subvalue,
  icon: Icon,
  trend,
  trendLabel,
  tone = 'orange',
  onClick,
  badge
}) {
  const toneClasses = {
    orange: 'bg-[#FF7134]/10 text-[#FF7134] border-[#FF7134]/20 dark:bg-[#FF7134]/15 dark:text-[#FF965E]',
    navy: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#252D3A] dark:text-[#F5F7FA] dark:border-[#252D3A]',
    emerald: 'bg-[#28C78A]/10 text-[#28C78A] border-[#28C78A]/20 dark:bg-[#28C78A]/15 dark:text-[#28C78A]',
    teal: 'bg-[#28C78A]/10 text-[#28C78A] border-[#28C78A]/20 dark:bg-[#28C78A]/15 dark:text-[#28C78A]',
    blue: 'bg-sky-500/10 text-sky-600 border-sky-500/20 dark:bg-sky-500/15 dark:text-sky-400',
    amber: 'bg-[#F5B942]/10 text-[#F5B942] border-[#F5B942]/20 dark:bg-[#F5B942]/15 dark:text-[#F5B942]',
    rose: 'bg-rose-500/10 text-rose-600 border-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400'
  };

  return (
    <div
      onClick={onClick}
      className={`group relative flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-4 shadow-saas-card transition-all duration-150 dark:border-[#252D3A] dark:bg-[#171D28] ${
        onClick ? 'cursor-pointer hover:border-[#FF7134]/40 dark:hover:border-[#FF7134]/40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#929BAC]">
          {title}
        </span>
        {badge && (
          <span className="rounded bg-slate-100 dark:bg-[#252D3A] px-1.5 py-0.5 text-[9px] font-bold text-slate-600 dark:text-[#F5F7FA]">
            {badge}
          </span>
        )}
        {Icon && (
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg border ${toneClasses[tone] || toneClasses.orange}`}>
            <Icon size={16} />
          </div>
        )}
      </div>

      <div className="my-2">
        <div className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-[#F5F7FA] num-tabular">
          {value}
        </div>
        {subvalue && <p className="text-[11px] font-medium text-slate-500 dark:text-[#929BAC] mt-0.5">{subvalue}</p>}
      </div>

      {trendLabel && (
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-[#929BAC] border-t border-slate-100 dark:border-[#252D3A] pt-2 mt-1">
          {trend === 'up' && <TrendingUp size={13} className="text-[#28C78A]" />}
          {trend === 'down' && <TrendingDown size={13} className="text-rose-500" />}
          {trend === 'alert' && <AlertTriangle size={13} className="text-[#FF7134]" />}
          <span>{trendLabel}</span>
        </div>
      )}
    </div>
  );
}

export function DataTable({
  columns = [],
  data = [],
  searchable = true,
  searchPlaceholder = 'Filter records…',
  onSearch,
  exportFilename,
  actions,
  loading = false,
  emptyTitle = 'No records found',
  emptySubtitle = 'There are no active entries matching your criteria.'
}) {
  const [filter, setFilter] = useState('');
  const [sortCol, setSortCol] = useState(null);
  const [sortDir, setSortDir] = useState('asc');

  const handleSort = (key) => {
    if (sortCol === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortCol(key);
      setSortDir('asc');
    }
  };

  const filteredData = data.filter((item) => {
    if (!filter) return true;
    const term = filter.toLowerCase();
    return Object.values(item).some((val) => String(val || '').toLowerCase().includes(term));
  });

  const sortedData = [...filteredData].sort((a, b) => {
    if (!sortCol) return 0;
    const valA = a[sortCol];
    const valB = b[sortCol];
    if (valA < valB) return sortDir === 'asc' ? -1 : 1;
    if (valA > valB) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const exportCSV = () => {
    if (!data.length) return;
    const headers = columns.map((c) => c.header).join(',');
    const rows = sortedData.map((row) =>
      columns.map((c) => `"${String(row[c.accessor] || '').replace(/"/g, '""')}"`).join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${exportFilename || 'patex-data'}-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        {searchable && (
          <div className="relative w-full sm:max-w-xs">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                onSearch?.(e.target.value);
              }}
              className="!pl-9 !py-1.5 !text-xs !rounded-lg"
            />
          </div>
        )}
        <div className="flex items-center gap-2 ml-auto">
          {exportFilename && (
            <Button variant="outline" onClick={exportCSV} className="!py-1.5 !px-2.5 !text-xs">
              <FileSpreadsheet size={13} />
              <span>Export CSV</span>
            </Button>
          )}
          <Button variant="outline" onClick={() => window.print()} className="!py-1.5 !px-2.5 !text-xs no-print">
            <Printer size={13} />
            <span>Print</span>
          </Button>
          {actions}
        </div>
      </div>

      <div className="table-wrap">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  onClick={() => col.sortable !== false && handleSort(col.accessor)}
                  className={`cursor-pointer select-none ${col.align === 'right' ? 'text-right' : ''} ${
                    col.align === 'center' ? 'text-center' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span>{col.header}</span>
                    {sortCol === col.accessor && (
                      <span>{sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />}</span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-slate-400">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#E67E35] border-t-transparent" />
                  <p className="mt-2 text-xs">Loading records…</p>
                </td>
              </tr>
            ) : sortedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center">
                  <Empty title={emptyTitle} text={emptySubtitle} />
                </td>
              </tr>
            ) : (
              sortedData.map((row, rIdx) => (
                <tr key={row._id || rIdx}>
                  {columns.map((col, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 ${
                        col.align === 'right' ? 'text-right' : ''
                      } ${col.align === 'center' ? 'text-center' : ''}`}
                    >
                      {col.render ? col.render(row[col.accessor], row) : row[col.accessor]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function GlobalSearchModal({ open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (open && e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const quickLinks = [
    { label: 'Operations Dashboard', path: '/dashboard', category: 'Overview', icon: Layers },
    { label: 'Materials & Dollar Bundles', path: '/materials', category: 'Inventory', icon: PackageOpen },
    { label: 'Production Floor Tracking', path: '/production', category: 'Manufacturing', icon: Factory },
    { label: 'Stitching Management', path: '/stitching', category: 'Manufacturing', icon: Scissors },
    { label: 'Packing Management (10 pcs / unit)', path: '/packing', category: 'Manufacturing', icon: PackageCheck },
    { label: 'Workers & Payment Ledger', path: '/workers', category: 'Workforce', icon: Users },
    { label: 'Trunks Orders', path: '/orders', category: 'Orders', icon: ClipboardList },
    { label: 'Production & Payment Reports', path: '/reports', category: 'Analytics', icon: BarChart3 },
    { label: 'System Settings', path: '/settings', category: 'Configuration', icon: Settings },
    { label: 'Bundle Receipts (GRN Inward)', path: '/receipts', category: 'Inventory', icon: PackageOpen },
    { label: 'Stitching Payroll', path: '/stitching-payments', category: 'Accounts', icon: Wallet },
    { label: 'Outbound Dispatches & Challans', path: '/dispatch', category: 'Logistics', icon: Truck },
    { label: 'Dollar & Client Enterprises', path: '/companies', category: 'Partners', icon: ExternalLink },
    { label: 'Operational Insights', path: '/insights', category: 'Analytics', icon: Info }
  ];

  const matches = quickLinks.filter(
    (item) =>
      item.label.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#142235]/65 p-4 pt-16 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-xl rounded-xl border border-[#223650] bg-[#142235] shadow-2xl overflow-hidden text-slate-100">
        <div className="flex items-center gap-3 border-b border-[#223650] px-4 py-3.5">
          <Search size={18} className="text-[#E67E35] shrink-0" />
          <input
            autoFocus
            type="text"
            placeholder="Search modules, orders, Dollar bundles, workers… (Esc to exit)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="!border-none !bg-transparent !p-0 !text-sm !text-white focus:!ring-0 placeholder:text-slate-400"
          />
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:text-white">
            <X size={16} />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 divide-y divide-[#223650]/60">
          {matches.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              No matching modules found for "{query}".
            </div>
          ) : (
            matches.map((item, idx) => {
              const Icon = item.icon || ExternalLink;
              return (
                <div
                  key={idx}
                  onClick={() => {
                    navigate(item.path);
                    onClose();
                  }}
                  className="flex items-center justify-between p-2.5 rounded-lg hover:bg-[#1B2D45] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-7 w-7 items-center justify-center rounded bg-[#0E1826] text-[#E67E35]">
                      <Icon size={14} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{item.label}</p>
                      <p className="text-[10px] text-slate-400">{item.category}</p>
                    </div>
                  </div>
                  <ArrowRight size={14} className="text-slate-400" />
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-[#223650] px-4 py-2 text-[10px] text-slate-400 flex justify-between bg-[#0E1826]">
          <span>
            Press <kbd className="px-1 py-0.5 rounded bg-[#1B2D45] text-[#F9AD78] font-mono">Ctrl+K</kbd> anywhere
          </span>
          <span>PATEX Garments ERP</span>
        </div>
      </div>
    </div>
  );
}

export function Empty({ title, text }) {
  return (
    <div className="py-12 text-center text-slate-500 dark:text-slate-400">
      <p className="font-semibold text-slate-700 dark:text-slate-200 text-sm">{title}</p>
      <p className="mt-0.5 text-xs text-slate-400">{text}</p>
    </div>
  );
}

export function ErrorBanner({ error, onClose }) {
  if (!error) return null;
  return (
    <div className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
      <span className="font-medium">{error}</span>
      {onClose && (
        <button onClick={onClose} className="rounded p-1 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/50">
          ✕
        </button>
      )}
    </div>
  );
}

export function Modal({ open, title, children, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#142235]/60 p-4 backdrop-blur-[2px] transition-all duration-200">
      <div className="my-8 w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#111C2D]">
        <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Confirm({ open, title, text, onConfirm, onClose }) {
  const { t } = useTranslation();
  if (!open) return null;
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="mb-6 text-sm text-slate-600 dark:text-slate-300">{text}</p>
      <div className="flex justify-end gap-2.5">
        <Button variant="secondary" onClick={onClose}>
          {t('cancel', 'Cancel')}
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {t('confirm', 'Confirm')}
        </Button>
      </div>
    </Modal>
  );
}

export function Field({ label, children, required }) {
  return (
    <div className="space-y-1">
      <label className="flex items-center justify-between">
        <span>{label}</span>
        {required && <span className="text-rose-500 font-bold">*</span>}
      </label>
      {children}
    </div>
  );
}

export function Pagination({ page, total, limit, onPage }) {
  const { t } = useTranslation();
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="mt-4 flex items-center justify-between text-xs">
      <span className="font-medium text-slate-500 dark:text-slate-400">
        {t('showing', 'Showing')}{' '}
        <span className="font-bold text-slate-800 dark:text-slate-200">{total}</span> {t('records', 'records')} ·{' '}
        {t('page', 'Page')} <span className="font-bold text-slate-800 dark:text-slate-200">{page}</span> {t('of', 'of')}{' '}
        {pages}
      </span>
      <div className="flex gap-1.5">
        <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)} className="!py-1 !px-2.5 !text-xs !rounded">
          {t('previous', 'Prev')}
        </Button>
        <Button variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)} className="!py-1 !px-2.5 !text-xs !rounded">
          {t('next', 'Next')}
        </Button>
      </div>
    </div>
  );
}
