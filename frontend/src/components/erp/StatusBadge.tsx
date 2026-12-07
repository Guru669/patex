import { cn } from '@/lib/utils';

export type BadgeTone = 'slate' | 'orange' | 'navy' | 'green' | 'amber' | 'red' | 'blue';

const toneClasses: Record<BadgeTone, string> = {
  slate: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  orange: 'bg-[#FFF3EA] text-[#C25711] border-[#FDCEAC] dark:bg-[#E67E35]/15 dark:text-[#F9AD78] dark:border-[#E67E35]/30',
  navy: 'bg-[#EEF2F7] text-[#142235] border-[#CBD5E1] dark:bg-[#1B2D45] dark:text-slate-200 dark:border-[#243B59]',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  amber: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  red: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  blue: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60'
};

export function inferStatusTone(status?: string): BadgeTone {
  const s = String(status || '').toLowerCase();
  if (['completed', 'paid', 'active', 'confirmed', 'ready for dispatch'].includes(s)) return 'green';
  if (['cancelled', 'inactive', 'unpaid', 'overdue', 'low'].includes(s)) return 'red';
  if (s.includes('partial') || ['draft', 'pending', 'issued'].includes(s)) return 'amber';
  if (['in production', 'in_progress', 'stitching', 'packing'].includes(s)) return 'orange';
  return 'slate';
}

interface StatusBadgeProps {
  status?: string;
  tone?: BadgeTone;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, tone, label, className }: StatusBadgeProps) {
  const resolvedTone = tone || inferStatusTone(status);
  const text = label || (status ? status.replace(/_/g, ' ') : '—');
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider whitespace-nowrap',
        toneClasses[resolvedTone],
        className
      )}
    >
      {text}
    </span>
  );
}
