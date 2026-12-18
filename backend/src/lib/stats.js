import mongoose from 'mongoose';
import { AuthUser, CollectionRequest, Payment } from '../models/index.js';
import { COLLECTED_STATES } from './utils.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Build the last 12 months skeleton and merge aggregation rows into it. */
function fillMonths(rows, fields) {
  const out = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const row = rows.find((r) => r._id.y === y && r._id.m === m) || {};
    const entry = { month: `${MONTHS[m - 1]} ${String(y).slice(2)}` };
    for (const f of fields) entry[f] = Math.round((row[f] || 0) * 100) / 100;
    out.push(entry);
  }
  return out;
}
const since12 = () => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
};
const monthKey = (field) => ({ y: { $year: field }, m: { $month: field } });

const weightOf = { $sum: { $ifNull: ['$items.actualWeight', 0] } };

/** Aggregations shared by Admin + Operator dashboards. `match` scopes to the operator when needed. */
async function sharedAggregations(match = {}) {
  const collectedMatch = { ...match, status: { $in: COLLECTED_STATES } };
  const [statusDist, categoryWeight, recycled, monthlyRequests, monthlyWeight, areaStats, centerPerf] = await Promise.all([
    CollectionRequest.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    // total collected waste by category
    CollectionRequest.aggregate([
      { $match: collectedMatch },
      { $unwind: '$items' },
      { $group: { _id: '$items.categoryName', weight: weightOf, requests: { $sum: 1 } } },
      { $sort: { weight: -1 } },
    ]),
    // recyclable vs non recyclable
    CollectionRequest.aggregate([
      { $match: match },
      { $unwind: '$items' },
      { $match: { 'items.processingStatus': 'PROCESSED' } },
      {
        $group: {
          _id: null,
          recyclable: { $sum: { $ifNull: ['$items.recyclableWeight', 0] } },
          nonRecyclable: { $sum: { $ifNull: ['$items.nonRecyclableWeight', 0] } },
        },
      },
    ]),
    CollectionRequest.aggregate([
      { $match: { ...match, createdAt: { $gte: since12() } } },
      { $group: { _id: monthKey('$createdAt'), requests: { $sum: 1 } } },
    ]),
    CollectionRequest.aggregate([
      { $match: { ...collectedMatch, collectedAt: { $gte: since12() } } },
      { $group: { _id: monthKey('$collectedAt'), weight: { $sum: '$totalActualWeight' }, collected: { $sum: 1 } } },
    ]),
    // area wise statistics
    CollectionRequest.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$pickup.areaName',
          requests: { $sum: 1 },
          weight: { $sum: '$totalActualWeight' },
          revenue: { $sum: { $cond: [{ $eq: ['$paymentStatus', 'PAID'] }, { $ifNull: ['$finalFee', 0] }, 0] } },
        },
      },
      { $sort: { requests: -1 } },
      { $limit: 12 },
    ]),
    // recycling center performance
    CollectionRequest.aggregate([
      { $match: match },
      { $unwind: '$items' },
      { $match: { 'items.processingStatus': 'PROCESSED', 'items.recyclingCenterName': { $ne: '' } } },
      {
        $group: {
          _id: '$items.recyclingCenterName',
          processed: { $sum: { $add: [{ $ifNull: ['$items.recyclableWeight', 0] }, { $ifNull: ['$items.nonRecyclableWeight', 0] }] } },
          recyclable: { $sum: { $ifNull: ['$items.recyclableWeight', 0] } },
          nonRecyclable: { $sum: { $ifNull: ['$items.nonRecyclableWeight', 0] } },
          batches: { $sum: 1 },
        },
      },
      {
        $addFields: {
          recyclingRate: { $cond: [{ $gt: ['$processed', 0] }, { $round: [{ $multiply: [{ $divide: ['$recyclable', '$processed'] }, 100] }, 1] }, 0] },
        },
      },
      { $sort: { processed: -1 } },
    ]),
  ]);

  const r = recycled[0] || { recyclable: 0, nonRecyclable: 0 };
  return {
    statusDistribution: statusDist.map((s) => ({ status: s._id, count: s.count })),
    categoryDistribution: categoryWeight.map((c) => ({ name: c._id, weight: Math.round(c.weight * 100) / 100, requests: c.requests })),
    recycling: {
      recyclable: Math.round(r.recyclable * 100) / 100,
      nonRecyclable: Math.round(r.nonRecyclable * 100) / 100,
    },
    monthlyRequests: fillMonths(monthlyRequests, ['requests']),
    monthlyCollected: fillMonths(monthlyWeight, ['weight', 'collected']),
    areaStats: areaStats.map((a) => ({ area: a._id || 'Unknown', requests: a.requests, weight: Math.round(a.weight * 100) / 100, revenue: Math.round(a.revenue * 100) / 100 })),
    centerPerformance: centerPerf.map((c) => ({
      center: c._id,
      processed: Math.round(c.processed * 100) / 100,
      recyclable: Math.round(c.recyclable * 100) / 100,
      nonRecyclable: Math.round(c.nonRecyclable * 100) / 100,
      batches: c.batches,
      recyclingRate: c.recyclingRate,
    })),
  };
}

export async function adminStats() {
  const [customers, operators, statusCounts, weightAgg, revenueAgg, monthlyRevenue, shared] = await Promise.all([
    AuthUser.countDocuments({ role: 'customer' }),
    AuthUser.countDocuments({ role: 'operator' }),
    CollectionRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    CollectionRequest.aggregate([{ $match: { status: { $in: COLLECTED_STATES } } }, { $group: { _id: null, weight: { $sum: '$totalActualWeight' } } }]),
    Payment.aggregate([{ $match: { status: 'PAID' } }, { $group: { _id: null, revenue: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Payment.aggregate([{ $match: { status: 'PAID', paidAt: { $gte: since12() } } }, { $group: { _id: monthKey('$paidAt'), revenue: { $sum: '$amount' } } }]),
    sharedAggregations({}),
  ]);
  const c = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));
  const total = statusCounts.reduce((a, s) => a + s.count, 0);
  const monthly = shared.monthlyRequests.map((m, i) => ({ ...m, ...fillMonths(monthlyRevenue, ['revenue'])[i] }));
  return {
    cards: {
      totalCustomers: customers,
      totalOperators: operators,
      totalRequests: total,
      pendingRequests: (c.REQUESTED || 0) + (c.APPROVED || 0),
      scheduledPickups: c.SCHEDULED || 0,
      completedRequests: c.COMPLETED || 0,
      totalWasteCollected: Math.round((weightAgg[0]?.weight || 0) * 100) / 100,
      totalRecycledWaste: shared.recycling.recyclable,
      totalRevenue: Math.round((revenueAgg[0]?.revenue || 0) * 100) / 100,
    },
    ...shared,
    monthly,
  };
}

export async function operatorStats(operatorId) {
  const oid = new mongoose.Types.ObjectId(String(operatorId));
  const match = { operator: oid };
  const [counts, weight, shared] = await Promise.all([
    CollectionRequest.aggregate([{ $match: match }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    CollectionRequest.aggregate([{ $match: { ...match, status: { $in: COLLECTED_STATES } } }, { $group: { _id: null, weight: { $sum: '$totalActualWeight' } } }]),
    sharedAggregations(match),
  ]);
  const c = Object.fromEntries(counts.map((s) => [s._id, s.count]));
  const total = counts.reduce((a, s) => a + s.count, 0);
  return {
    cards: {
      totalAssigned: total,
      newAssigned: c.APPROVED || 0,
      scheduledPickups: c.SCHEDULED || 0,
      collectedRequests: (c.COLLECTED || 0) + (c.AWAITING_PAYMENT || 0) + (c.PAID || 0) + (c.COMPLETED || 0),
      completedRequests: c.COMPLETED || 0,
      totalCollectedWeight: Math.round((weight[0]?.weight || 0) * 100) / 100,
    },
    ...shared,
  };
}

export async function customerStats(customerId) {
  const cid = new mongoose.Types.ObjectId(String(customerId));
  const [counts, weight, paid] = await Promise.all([
    CollectionRequest.aggregate([{ $match: { customer: cid } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    CollectionRequest.aggregate([{ $match: { customer: cid, status: { $in: COLLECTED_STATES } } }, { $group: { _id: null, weight: { $sum: '$totalActualWeight' } } }]),
    Payment.aggregate([{ $match: { customer: cid, status: 'PAID' } }, { $group: { _id: null, amount: { $sum: '$amount' } } }]),
  ]);
  const c = Object.fromEntries(counts.map((s) => [s._id, s.count]));
  const total = counts.reduce((a, s) => a + s.count, 0);
  return {
    cards: {
      totalRequests: total,
      pendingRequests: (c.REQUESTED || 0) + (c.APPROVED || 0),
      scheduledPickups: c.SCHEDULED || 0,
      completedCollections: c.COMPLETED || 0,
      totalWasteCollected: Math.round((weight[0]?.weight || 0) * 100) / 100,
      totalAmountPaid: Math.round((paid[0]?.amount || 0) * 100) / 100,
    },
    statusOverview: counts.map((s) => ({ status: s._id, count: s.count })),
  };
}
