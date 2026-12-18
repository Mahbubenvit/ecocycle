import { Router } from 'express';
import { z } from 'zod';
import { customerOnly } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Area, Category, CollectionRequest, Payment } from '../models/index.js';
import { asyncHandler, badRequest, conflict, notFound } from '../lib/errors.js';
import { notify, notifyAdmins } from '../lib/notify.js';
import { customerStats } from '../lib/stats.js';
import { createCheckout, settleSession, cancelSession } from '../lib/payments.js';
import {
  CANCELLABLE_BY_CUSTOMER,
  COLLECTED_STATES,
  REQUEST_STATUSES,
  TIME_SLOTS,
  computeFee,
  escapeRegex,
  isObjectId,
  makeRequestNumber,
  pageMeta,
  parseListQuery,
  round2,
  toObjectId,
} from '../lib/utils.js';

const router = Router();
router.use(customerOnly);

router.get(
  '/stats',
  asyncHandler(async (req, res) => {
    const stats = await customerStats(req.user.id);
    const recent = await CollectionRequest.find({ customer: req.user._id })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('requestNumber status paymentStatus estimatedFee finalFee createdAt items.categoryName')
      .lean();
    res.json({ success: true, data: { ...stats, recent } });
  })
);

/* ---------- eco leaderboard (anonymised: first name + last initial, nothing else) ---------- */
const maskName = (n = '') => {
  const parts = String(n).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Eco hero';
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
};
router.get(
  '/leaderboard',
  asyncHandler(async (req, res) => {
    const rows = await CollectionRequest.aggregate([
      { $match: { status: { $in: COLLECTED_STATES }, totalActualWeight: { $gt: 0 } } },
      { $group: { _id: '$customer', weight: { $sum: '$totalActualWeight' }, pickups: { $sum: 1 }, name: { $last: '$customerSnapshot.name' } } },
      { $sort: { weight: -1, _id: 1 } },
    ]);
    const me = String(req.user._id);
    const idx = rows.findIndex((r) => String(r._id) === me);
    res.json({
      success: true,
      data: {
        top: rows.slice(0, 5).map((r, i) => ({ rank: i + 1, name: maskName(r.name), weight: Math.round(r.weight * 100) / 100, pickups: r.pickups, isMe: String(r._id) === me })),
        me: idx >= 0 ? { rank: idx + 1, weight: Math.round(rows[idx].weight * 100) / 100, pickups: rows[idx].pickups } : null,
        participants: rows.length,
      },
    });
  })
);

/* ---------- create request ---------- */
const createSchema = z.object({
  items: z
    .array(
      z.object({
        categoryId: z.string().refine(isObjectId, 'Invalid category'),
        estimatedWeight: z.coerce.number({ error: 'Weight must be a number' }).min(0.1, 'Minimum weight is 0.1 kg').max(5000, 'Maximum weight is 5000 kg'),
        description: z.string().trim().max(300, 'Description is too long').optional().default(''),
        image: z.string().url('Invalid image URL').optional().or(z.literal('')).default(''),
      })
    )
    .min(1, 'Select at least one waste category')
    .max(12),
  pickup: z.object({
    address: z.string().trim().min(8, 'Please enter a full pickup address').max(250),
    areaId: z.string().refine(isObjectId, 'Select a service area'),
    preferredDate: z.coerce.date({ error: 'Choose a valid date' }),
    preferredTimeSlot: z.enum(TIME_SLOTS, { error: 'Choose a time slot' }),
    instructions: z.string().trim().max(400).optional().default(''),
  }),
});

router.post(
  '/requests',
  validate(createSchema),
  asyncHandler(async (req, res) => {
    const { items, pickup } = req.body;
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (pickup.preferredDate < today) throw badRequest('Preferred pickup date cannot be in the past');

    const ids = items.map((i) => i.categoryId);
    if (new Set(ids).size !== ids.length) throw badRequest('Each waste category can only be selected once');
    const cats = await Category.find({ _id: { $in: ids }, isActive: true }).lean();
    if (cats.length !== ids.length) throw badRequest('One or more selected categories are not available');
    const area = await Area.findOne({ _id: pickup.areaId, isActive: true }).lean();
    if (!area) throw badRequest('Selected area is not an active service area');

    const docs = items.map((i) => {
      const c = cats.find((x) => String(x._id) === i.categoryId);
      return {
        category: c._id,
        categoryName: c.name,
        categoryImage: c.image,
        unitPrice: c.pricePerKg, // price is saved with the request
        estimatedWeight: i.estimatedWeight,
        description: i.description,
        image: i.image,
      };
    });
    const estimatedFee = computeFee(docs, 'estimatedWeight');

    let created;
    for (let attempt = 0; attempt < 5 && !created; attempt++) {
      try {
        created = await CollectionRequest.create({
          requestNumber: makeRequestNumber(),
          customer: req.user._id,
          customerSnapshot: { name: req.user.name, email: req.user.email, phone: req.user.phone },
          items: docs,
          pickup: {
            address: pickup.address,
            area: area._id,
            areaName: area.name,
            city: area.city,
            preferredDate: pickup.preferredDate,
            preferredTimeSlot: pickup.preferredTimeSlot,
            instructions: pickup.instructions,
          },
          status: 'REQUESTED',
          paymentStatus: 'UNPAID',
          estimatedFee,
          timeline: [{ status: 'REQUESTED', note: 'Request submitted', byRole: 'customer', byName: req.user.name }],
        });
      } catch (e) {
        if (e?.code !== 11000 || !String(e.message).includes('requestNumber')) throw e;
      }
    }
    if (!created) throw conflict('Could not generate a request number. Please retry.');

    await notifyAdmins({
      title: 'New collection request',
      message: `${req.user.name} submitted ${created.requestNumber} (${docs.length} categories, est. ${estimatedFee.toFixed(2)}).`,
      type: 'request',
      link: `/admin/requests?q=${created.requestNumber}`,
    });
    await notify(req.user._id, {
      title: 'Request submitted',
      message: `Your request ${created.requestNumber} was received and is waiting for admin approval.`,
      type: 'request',
      link: `/dashboard/requests/${created._id}`,
    });
    res.status(201).json({ success: true, message: 'Collection request submitted', data: created });
  })
);

/* ---------- list / detail / cancel ---------- */
router.get(
  '/requests',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parseListQuery(req.query, { sortable: { createdAt: 'createdAt', date: 'pickup.preferredDate', fee: 'estimatedFee' } });
    const filter = { customer: req.user._id };
    if (req.query.status && REQUEST_STATUSES.includes(String(req.query.status))) filter.status = req.query.status;
    if (req.query.q) filter.requestNumber = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 40)), 'i');
    const [data, total] = await Promise.all([
      CollectionRequest.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      CollectionRequest.countDocuments(filter),
    ]);
    res.json({ success: true, data, meta: pageMeta(total, page, limit) });
  })
);

router.get(
  '/requests/:id',
  asyncHandler(async (req, res) => {
    toObjectId(req.params.id);
    // ownership enforced in the query
    const doc = await CollectionRequest.findOne({ _id: req.params.id, customer: req.user._id }).lean();
    if (!doc) throw notFound('Request not found');
    const payments = await Payment.find({ request: doc._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: { ...doc, payments } });
  })
);

router.post(
  '/requests/:id/cancel',
  asyncHandler(async (req, res) => {
    toObjectId(req.params.id);
    const doc = await CollectionRequest.findOneAndUpdate(
      { _id: req.params.id, customer: req.user._id, status: { $in: CANCELLABLE_BY_CUSTOMER } },
      {
        $set: { status: 'CANCELLED', cancelReason: 'Cancelled by customer' },
        $push: { timeline: { status: 'CANCELLED', note: 'Cancelled by customer', byRole: 'customer', byName: req.user.name } },
      },
      { new: true }
    );
    if (!doc) {
      const exists = await CollectionRequest.exists({ _id: req.params.id, customer: req.user._id });
      if (!exists) throw notFound('Request not found');
      throw conflict('This request can no longer be cancelled');
    }
    if (doc.operator) {
      await notify(doc.operator, { title: 'Request cancelled', message: `${doc.requestNumber} was cancelled by the customer.`, type: 'request', link: '/operator/requests' });
    }
    await notifyAdmins({ title: 'Request cancelled', message: `${doc.requestNumber} was cancelled by ${req.user.name}.`, type: 'request', link: `/admin/requests?q=${doc.requestNumber}` });
    res.json({ success: true, message: 'Request cancelled', data: doc });
  })
);

/* ---------- payments ---------- */
router.get(
  '/payments',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parseListQuery(req.query, { sortable: { createdAt: 'createdAt', amount: 'amount' } });
    const filter = { customer: req.user._id };
    if (['PENDING', 'PAID', 'FAILED', 'CANCELLED'].includes(String(req.query.status))) filter.status = req.query.status;
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 40)), 'i');
      filter.$or = [{ requestNumber: rx }, { transactionId: rx }, { paymentRef: rx }];
    }
    const [data, total] = await Promise.all([Payment.find(filter).sort(sort).skip(skip).limit(limit).lean(), Payment.countDocuments(filter)]);
    res.json({ success: true, data, meta: pageMeta(total, page, limit) });
  })
);

router.get(
  '/payments/:id',
  asyncHandler(async (req, res) => {
    toObjectId(req.params.id);
    const p = await Payment.findOne({ _id: req.params.id, customer: req.user._id }).lean();
    if (!p) throw notFound('Payment not found');
    res.json({ success: true, data: p });
  })
);

router.post(
  '/payments/checkout',
  validate(z.object({ requestId: z.string().refine(isObjectId, 'Invalid request') })),
  asyncHandler(async (req, res) => {
    const out = await createCheckout(req.user, req.body.requestId);
    res.json({ success: true, data: out });
  })
);

// Called by the success page. The frontend is NOT trusted: we ask Stripe server-side.
router.post(
  '/payments/verify',
  validate(z.object({ sessionId: z.string().min(10).max(200) })),
  asyncHandler(async (req, res) => {
    const p = await settleSession(req.body.sessionId, { expectCustomerId: req.user._id });
    res.json({ success: true, data: p });
  })
);

router.post(
  '/payments/cancel',
  validate(z.object({ sessionId: z.string().min(10).max(200) })),
  asyncHandler(async (req, res) => {
    const p = await cancelSession(req.body.sessionId, req.user._id);
    res.json({ success: true, data: p });
  })
);

// helper for the request form
router.get('/meta', (req, res) => res.json({ success: true, data: { timeSlots: TIME_SLOTS } }));

export default router;
