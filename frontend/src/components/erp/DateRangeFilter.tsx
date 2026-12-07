import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';

export type QuickPeriod = 'today' | '7d' | '30d' | 'this_month' | 'all';

interface DateRangeFilterProps {
  from?: string;
  to?: string;
  onFromChange?: (v: string) => void;
  onToChange?: (v: string) => void;
  period?: QuickPeriod;
  onPeriodChange?: (p: QuickPeriod) => void;
  mode?: 'presets' | 'range' | 'both';
  className?: string;
}

const presets: { id: QuickPeriod; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: 'this_month', label: 'Month' },
  { id: 'all', label: 'All' }
];

export function DateRangeFilter({
  from = '',
  to = '',
  onFromChange,
  onToChange,
  period = 'all',
  onPeriodChange,
  mode = 'presets',
  className
}: DateRangeFilterProps) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      {(mode === 'presets' || mode === 'both') && onPeriodChange && (
        <div className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 bg-[#F7F8FA] p-0.5 dark:border-slate-700 dark:bg-[#0E1826]">
          <Calendar size={13} className="mx-1.5 text-slate-400 hidden sm:block" />
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPeriodChange(p.id)}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors',
                period === p.id
                  ? 'bg-[#142235] text-white shadow-sm dark:bg-[#E67E35]'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {(mode === 'range' || mode === 'both') && onFromChange && onToChange && (
        <div className="flex items-center gap-1.5">
          <input
            type="date"
            value={from}
            onChange={(e) => onFromChange(e.target.value)}
            className="!w-auto !py-1 !px-2 !text-xs"
            aria-label="From date"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={to}
            onChange={(e) => onToChange(e.target.value)}
            className="!w-auto !py-1 !px-2 !text-xs"
            aria-label="To date"
          />
        </div>
      )}
    </div>
  );
}
