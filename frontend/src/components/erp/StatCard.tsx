import { type LucideIcon, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import { SpotlightCard, CountUp } from '../reactbits';
import { cn } from '@/lib/utils';

export type StatTone = 'orange' | 'navy' | 'green' | 'amber' | 'red' | 'blue';

interface StatCardProps {
  title: string;
  numericValue?: number;
  value?: string | number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  subvalue?: string;
  icon?: LucideIcon;
  tone?: StatTone;
  trend?: 'up' | 'down' | 'alert';
  trendLabel?: string;
  badge?: string;
  onClick?: () => void;
  className?: string;
}

const iconTones: Record<StatTone, string> = {
  orange: 'bg-[#FFF3EA] text-[#E67E35] border-[#FDCEAC] dark:bg-[#E67E35]/15 dark:border-[#E67E35]/30',
  navy: 'bg-[#EEF2F7] text-[#142235] border-[#CBD5E1] dark:bg-[#1B2D45] dark:text-slate-200 dark:border-[#243B59]',
  green: 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800/60',
  amber: 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-800/60',
  red: 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/50 dark:text-rose-400 dark:border-rose-800/60',
  blue: 'bg-sky-50 text-sky-600 border-sky-200 dark:bg-sky-950/50 dark:text-sky-400 dark:border-sky-800/60'
};

export function StatCard({
  title,
  numericValue,
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  subvalue,
  icon: Icon,
  tone = 'orange',
  trend,
  trendLabel,
  badge,
  onClick,
  className
}: StatCardProps) {
  return (
    <SpotlightCard onClick={onClick} className={cn('p-4', className)}>
      <div className="flex h-full flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="block truncate text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {title}
            </span>
            {badge && (
              <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {badge}
              </span>
            )}
          </div>
          {Icon && (
            <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border', iconTones[tone])}>
              <Icon size={16} />
            </div>
          )}
        </div>

        <div>
          <div className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white num-tabular">
            {numericValue !== undefined ? (
              <CountUp to={numericValue} prefix={prefix} suffix={suffix} decimals={decimals} />
            ) : (
              value
            )}
          </div>
          {subvalue && (
            <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
              {subvalue}
            </p>
          )}
        </div>

        {trendLabel && (
          <div className="flex items-center gap-1.5 border-t border-slate-100 pt-2 text-[11px] font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {trend === 'up' && <TrendingUp size={13} className="text-emerald-600 shrink-0" />}
            {trend === 'down' && <TrendingDown size={13} className="text-rose-600 shrink-0" />}
            {trend === 'alert' && <AlertTriangle size={13} className="text-[#E67E35] shrink-0" />}
            <span className="truncate">{trendLabel}</span>
          </div>
        )}
      </div>
    </SpotlightCard>
  );
}
