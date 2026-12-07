import { useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, FileSpreadsheet, Printer } from 'lucide-react';
import { SearchFilter } from './SearchFilter';
import { EmptyState } from './EmptyState';
import { Button } from '../ui/button';
import { cn } from '@/lib/utils';

export interface DataColumn<T> {
  key: string;
  header: string;
  accessor?: keyof T | string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  render?: (row: T) => ReactNode;
  csvValue?: (row: T) => string | number;
}

interface DataTableProps<T> {
  columns: DataColumn<T>[];
  data: T[];
  rowKey?: (row: T, index: number) => string;
  searchable?: boolean;
  searchPlaceholder?: string;
  exportFilename?: string;
  showPrint?: boolean;
  toolbarExtra?: ReactNode;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  rowKey,
  searchable = true,
  searchPlaceholder = 'Filter table…',
  exportFilename,
  showPrint = false,
  toolbarExtra,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Adjust your filters or add a new record.',
  onRowClick
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const filtered = useMemo(() => {
    if (!query.trim()) return data;
    const term = query.toLowerCase();
    return data.filter((row) =>
      Object.values(row).some((v) => {
        if (v && typeof v === 'object') {
          return JSON.stringify(v).toLowerCase().includes(term);
        }
        return String(v ?? '').toLowerCase().includes(term);
      })
    );
  }, [data, query]);

  const sorted = useMemo(() => {
    if (!sortCol) return filtered;
    const col = columns.find((c) => c.key === sortCol);
    const acc = (col?.accessor as string) || sortCol;
    return [...filtered].sort((a, b) => {
      const va = a[acc];
      const vb = b[acc];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'number' && typeof vb === 'number') {
        return sortDir === 'asc' ? va - vb : vb - va;
      }
      return sortDir === 'asc'
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    });
  }, [filtered, sortCol, sortDir, columns]);

  const toggleSort = (key: string) => {
    if (sortCol === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(key);
      setSortDir('asc');
    }
  };

  const handleExportCSV = () => {
    if (!sorted.length) return;
    const headers = columns.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(',');
    const rows = sorted.map((row) =>
      columns
        .map((c) => {
          const val = c.csvValue
            ? c.csvValue(row)
            : c.accessor
              ? row[c.accessor as string]
              : row[c.key];
          return `"${String(val ?? '').replace(/"/g, '""')}"`;
        })
        .join(',')
    );
    const csv = '\uFEFF' + [headers, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportFilename || 'patex-export'}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-3">
      {(searchable || exportFilename || showPrint || toolbarExtra) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 no-print">
          {searchable ? (
            <SearchFilter value={query} onChange={setQuery} placeholder={searchPlaceholder} />
          ) : (
            <div />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {toolbarExtra}
            {exportFilename && (
              <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={!sorted.length}>
                <FileSpreadsheet size={13} />
                <span>Export CSV</span>
              </Button>
            )}
            {showPrint && (
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer size={13} />
                <span>Print</span>
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr>
              {columns.map((col) => {
                const canSort = col.sortable !== false;
                return (
                  <th
                    key={col.key}
                    onClick={() => canSort && toggleSort(col.key)}
                    className={cn(
                      canSort && 'cursor-pointer select-none hover:text-slate-800 dark:hover:text-slate-200',
                      col.align === 'right' && 'text-right',
                      col.align === 'center' && 'text-center'
                    )}
                  >
                    <div
                      className={cn(
                        'inline-flex items-center gap-1',
                        col.align === 'right' && 'justify-end',
                        col.align === 'center' && 'justify-center'
                      )}
                    >
                      <span>{col.header}</span>
                      {canSort && sortCol === col.key && (
                        <span>{sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />}</span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="py-12 text-center text-slate-400">
                  <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#E67E35] border-t-transparent" />
                  <p className="mt-2 text-xs">Loading records…</p>
                </td>
              </tr>
            ) : sorted.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              sorted.map((row, idx) => (
                <tr
                  key={rowKey ? rowKey(row, idx) : String(row._id || row.id || idx)}
                  onClick={() => onRowClick?.(row)}
                  className={cn(onRowClick && 'cursor-pointer')}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200',
                        col.align === 'right' && 'text-right',
                        col.align === 'center' && 'text-center'
                      )}
                    >
                      {col.render
                        ? col.render(row)
                        : String(row[(col.accessor as string) || col.key] ?? '—')}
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
