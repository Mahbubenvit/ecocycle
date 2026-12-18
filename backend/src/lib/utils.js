import mongoose from 'mongoose';
import { badRequest } from './errors.js';

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const round3 = (n) => Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;

export const escapeRegex = (s = '') => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const isObjectId = (v) => mongoose.Types.ObjectId.isValid(String(v)) && String(v).length === 24;

export function toObjectId(v, label = 'id') {
  if (!isObjectId(v)) throw badRequest(`Invalid ${label}`);
  return new mongoose.Types.ObjectId(String(v));
}

/** Parse ?page=&limit=&sort= safely. `sortable` maps public sort keys to DB fields. */
export function parseListQuery(query, { sortable = {}, defaultSort = '-createdAt', maxLimit = 50 } = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || 10));
  const raw = String(query.sort || defaultSort);
  const desc = raw.startsWith('-');
  const key = raw.replace(/^-/, '');
  const field = sortable[key] || (key === 'createdAt' ? 'createdAt' : 'createdAt');
  return { page, limit, skip: (page - 1) * limit, sort: { [field]: desc ? -1 : 1, _id: -1 } };
}

export const pageMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function makeRequestNumber() {
  const d = new Date();
  const ymd = `${String(d.getUTCFullYear()).slice(2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0');
  return `WC-${ymd}-${rand}`;
}

export const REQUEST_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'SCHEDULED',
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
  'COMPLETED',
  'CANCELLED',
];
export const PAYMENT_STATUSES = ['UNPAID', 'PENDING', 'PAID', 'FAILED'];
export const TIME_SLOTS = ['08:00 - 10:00', '10:00 - 12:00', '12:00 - 14:00', '14:00 - 16:00', '16:00 - 18:00'];

export const CANCELLABLE_BY_CUSTOMER = ['REQUESTED', 'APPROVED', 'SCHEDULED'];
export const PRE_COLLECTION = ['REQUESTED', 'APPROVED', 'SCHEDULED'];
export const COLLECTED_STATES = ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'];

/** Final Fee = Sum(actualWeight x saved unit price) – always computed server side. */
export function computeFee(items, weightField) {
  return round2(items.reduce((sum, it) => sum + (Number(it[weightField]) || 0) * (Number(it.unitPrice) || 0), 0));
}
