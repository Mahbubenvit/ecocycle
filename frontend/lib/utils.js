export const cn = (...a) => a.filter(Boolean).join(' ');

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export const money = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const kg = (n) => `${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })} kg`;
export const dateFmt = (d, withTime = false) => {
  if (!d) return '—';
  const x = new Date(d);
  if (isNaN(x)) return '—';
  return x.toLocaleString('en-GB', withTime ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
};
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

/** Category images from the seed are relative (/categories/x.svg) and served by Next; uploads are absolute URLs. */
export const imgSrc = (u) => u || '/categories/plastic.svg';

export const TIME_SLOTS = ['08:00 - 10:00', '10:00 - 12:00', '12:00 - 14:00', '14:00 - 16:00', '16:00 - 18:00'];

export const STATUS_META = {
  REQUESTED: { label: 'Requested', cls: 'badge-info' },
  APPROVED: { label: 'Approved', cls: 'badge-primary' },
  REJECTED: { label: 'Rejected', cls: 'badge-error' },
  SCHEDULED: { label: 'Scheduled', cls: 'badge-secondary' },
  COLLECTED: { label: 'Collected', cls: 'badge-accent' },
  AWAITING_PAYMENT: { label: 'Awaiting payment', cls: 'badge-warning' },
  PAID: { label: 'Paid', cls: 'badge-success' },
  COMPLETED: { label: 'Completed', cls: 'badge-success' },
  CANCELLED: { label: 'Cancelled', cls: 'badge-neutral' },
  UNPAID: { label: 'Unpaid', cls: 'badge-ghost' },
  PENDING: { label: 'Pending', cls: 'badge-warning' },
  FAILED: { label: 'Failed', cls: 'badge-error' },
  PROCESSED: { label: 'Processed', cls: 'badge-success' },
};
export const REQUEST_STATUSES = ['REQUESTED', 'APPROVED', 'REJECTED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED', 'CANCELLED'];
export const PAYMENT_STATUSES = ['UNPAID', 'PENDING', 'PAID', 'FAILED'];
export const CHART_COLORS = ['#1d7a4b', '#e8b230', '#2b7a9b', '#cf4338', '#7a5af8', '#0e3b2b', '#f08c4a', '#6aa84f'];
