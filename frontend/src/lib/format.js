export function money(value, symbol = '₹') {
  if (value == null || value === '') return '—';
  return `${symbol}${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function qty(value) {
  if (value == null || value === '') return '—';
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 });
}

export function dateText(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString();
}

export function errorMessage(err, fallback = 'Request failed') {
  return err.response?.data?.message || err.message || fallback;
}

export const STATUSES = [
  'Draft',
  'Confirmed',
  'In Production',
  'Partially Completed',
  'Ready for Dispatch',
  'Partially Dispatched',
  'Completed',
  'Cancelled'
];
