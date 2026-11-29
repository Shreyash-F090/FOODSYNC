import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

export function formatDate(value, pattern = 'dd MMM yyyy') {
  if (!value) return '—';
  const date = typeof value === 'string' ? parseISO(value) : new Date(value);
  return isValid(date) ? format(date, pattern) : '—';
}

export function formatDateTime(value) {
  return formatDate(value, 'dd MMM yyyy, HH:mm');
}

export function formatRelativeTime(value) {
  if (!value) return '—';
  const date = typeof value === 'string' ? parseISO(value) : new Date(value);
  return isValid(date) ? formatDistanceToNow(date, { addSuffix: true }) : '—';
}

export function formatNumber(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return Number(value).toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatQty(value, unit = 'kg', decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return `${formatNumber(value, decimals)} ${unit}`;
}

export function formatCurrency(value, currency = 'INR') {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(Number(value));
}

export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return 'N/A';
  return `${Number(value).toFixed(decimals)}%`;
}

export function getDeadlineStatus(isoDate) {
  if (!isoDate) return { label: 'No deadline', tone: 'neutral', hoursLeft: null };
  const diffMs = new Date(isoDate).getTime() - Date.now();
  const hoursLeft = diffMs / (1000 * 60 * 60);
  if (hoursLeft <= 0) return { label: 'Expired', tone: 'danger', hoursLeft };
  if (hoursLeft <= 4) return { label: `${Math.ceil(hoursLeft)}h left`, tone: 'danger', hoursLeft };
  if (hoursLeft <= 12) return { label: `${Math.ceil(hoursLeft)}h left`, tone: 'warning', hoursLeft };
  return { label: `${Math.round(hoursLeft)}h left`, tone: 'success', hoursLeft };
}
