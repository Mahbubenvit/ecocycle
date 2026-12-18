import { Router } from 'express';
import { z } from 'zod';
import { operatorOnly } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { CollectionRequest, RecyclingCenter } from '../models/index.js';
import { asyncHandler, badRequest, conflict, notFound } from '../lib/errors.js';
import { notify, notifyAdmins } from '../lib/notify.js';
import { operatorStats } from '../lib/stats.js';
import {
  REQUEST_STATUSES,
  TIME_SLOTS,
  computeFee,
  escapeRegex,
  isObjectId,
  pageMeta,
  parseListQuery,
  round3,
  toObjectId,
} from '../lib/utils.js';

const router = Router();
router.use(operatorOnly);

/** Every operator query is scoped by `operator: req.user._id` -> an operator can never touch another's requests. */
const mine = (req, id) => ({ _id: id, operator: req.user._id });
const idParam = (req) => toObjectId(req.params.id, 'request id');

router.get(
  '/stats',
  asyncHandler(async (req, res) => res.json({ success: true, data: await operatorStats(req.user.id) }))
);

router.get(
  '/centers',
  asyncHandler(async (req, res) => {
    res.json({ success: true, data: await RecyclingCenter.find({ isActive: true }).sort({ name: 1 }).lean() });
  })
);

router.get(
  '/requests',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parseListQuery(req.query, {
      sortable: { createdAt: 'createdAt', date: 'pickup.preferredDate', weight: 'totalActualWeight', status: 'status' },
    });
    const filter = { operator: req.user._id };
    if (req.query.status && REQUEST_STATUSES.includes(String(req.query.status))) filter.status = req.query.status;
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 40)), 'i');
      filter.$or = [{ requestNumber: rx }, { 'customerSnapshot.name': rx }, { 'pickup.address': rx }];
    }
    if (req.query.areaId && isObjectId(req.query.areaId)) filter['pickup.area'] = req.query.areaId;
    if (req.query.from || req.query.to) {
      filter['pickup.preferredDate'] = {};
      if (req.query.from) filter['pickup.preferredDate'].$gte = new Date(String(req.query.from));
      if (req.query.to) filter['pickup.preferredDate'].$lte = new Date(String(req.query.to));
    }
    const [data, total] = await Promise.all([CollectionRequest.find(filter).sort(sort).skip(skip).limit(limit).lean(), CollectionRequest.countDocuments(filter)]);
    res.json({ success: true, data, meta: pageMeta(total, page, limit) });
  })
);

router.get(
  '/requests/:id',
  asyncHandler(async (req, res) => {
    const doc = await CollectionRequest.findOne(mine(req, idParam(req))).lean();
    if (!doc) throw notFound('Request not found');
    res.json({ success: true, data: doc });
  })
);

/* ---------- Step 2: schedule ---------- */
router.post(
  '/requests/:id/schedule',
  validate(
    z.object({
      date: z.coerce.date({ error: 'Choose a valid date' }),
      timeSlot: z.enum(TIME_SLOTS, { error: 'Choose a time slot' }),
    })
  ),
  asyncHandler(async (req, res) => {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (req.body.date < today) throw badRequest('Pickup date cannot be in the past');
    const doc = await CollectionRequest.findOneAndUpdate(
      { ...mine(req, idParam(req)), status: { $in: ['APPROVED', 'SCHEDULED'] } },
      {
        $set: { status: 'SCHEDULED', schedule: { date: req.body.date, timeSlot: req.body.timeSlot, confirmedAt: new Date() } },
        $push: { timeline: { status: 'SCHEDULED', note: `Pickup confirmed for ${req.body.date.toISOString().slice(0, 10)} (${req.body.timeSlot})`, byRole: 'operator', byName: req.user.name } },
      },
      { new: true }
    );
    if (!doc) throw conflict('Only approved or scheduled requests assigned to you can be scheduled');
    await notify(doc.customer, {
      title: 'Pickup scheduled',
      message: `${doc.requestNumber}: pickup confirmed for ${req.body.date.toISOString().slice(0, 10)}, ${req.body.timeSlot}.`,
      type: 'schedule',
      link: `/dashboard/requests/${doc._id}`,
    });
    res.json({ success: true, message: 'Pickup schedule saved', data: doc });
  })
);

/* ---------- Step 3 + 4: record collection (server computes the fee) ---------- */
const collectSchema = z.object({
  items: z
    .array(
      z.object({
        categoryId: z.string().refine(isObjectId, 'Invalid category'),
        actualWeight: z.coerce.number({ error: 'Weight must be a number' }).min(0, 'Weight cannot be negative').max(5000, 'Weight is unrealistically high'),
      })
    )
    .min(1),
  notes: z.string().trim().max(500).optional().default(''),
  proofImage: z.string().url().optional().or(z.literal('')).default(''),
  collectedAt: z.coerce.date().optional(),
});

router.post(
  '/requests/:id/collect',
  validate(collectSchema),
  asyncHandler(async (req, res) => {
    const doc = await CollectionRequest.findOne({ ...mine(req, idParam(req)), status: 'SCHEDULED' });
    if (!doc) throw conflict('Only scheduled requests assigned to you can be collected');

    // validate actual quantities: every category exactly once, all categories present
    const byId = new Map(req.body.items.map((i) => [i.categoryId, i.actualWeight]));
    if (byId.size !== req.body.items.length) throw badRequest('Duplicate category in collected items');
    for (const it of doc.items) {
      if (!byId.has(String(it.category))) throw badRequest(`Actual weight is required for ${it.categoryName}`);
    }
    if (byId.size !== doc.items.length) throw badRequest('Collected items must match the requested categories');
    const collectedAt = req.body.collectedAt || new Date();
    if (collectedAt.getTime() > Date.now() + 5 * 60_000) throw badRequest('Collection date cannot be in the future');

    doc.items.forEach((it) => {
      it.actualWeight = round3(byId.get(String(it.category)));
      it.processingStatus = 'PENDING';
    });
    const total = round3(doc.items.reduce((s, i) => s + i.actualWeight, 0));
    if (total <= 0) throw badRequest('Total collected weight must be greater than zero');

    doc.totalActualWeight = total;
    doc.finalFee = computeFee(doc.items, 'actualWeight'); // Sum(actual weight x SAVED price) – never from the client
    doc.collectionNotes = req.body.notes;
    doc.collectionProof = req.body.proofImage;
    doc.collectedAt = collectedAt;
    doc.status = 'COLLECTED';
    doc.timeline.push({ status: 'COLLECTED', note: `Collected ${total} kg`, byRole: 'operator', byName: req.user.name });
    await doc.save();

    await notify(doc.customer, {
      title: 'Waste collected',
      message: `${doc.requestNumber}: ${total} kg collected. Final fee ${doc.finalFee.toFixed(2)} is being confirmed.`,
      type: 'collection',
      link: `/dashboard/requests/${doc._id}`,
    });
    res.json({ success: true, message: 'Collection recorded', data: doc });
  })
);

/* ---------- Step D: confirm final fee -> AWAITING_PAYMENT ---------- */
router.post(
  '/requests/:id/finalize-fee',
  asyncHandler(async (req, res) => {
    const doc = await CollectionRequest.findOne({ ...mine(req, idParam(req)), status: 'COLLECTED' });
    if (!doc) throw conflict('Only collected requests can have their fee confirmed');
    const fee = computeFee(doc.items, 'actualWeight'); // recomputed again on the backend
    if (!(fee > 0)) throw badRequest('Final fee must be greater than zero');
    doc.finalFee = fee;
    doc.finalFeeConfirmedAt = new Date();
    doc.status = 'AWAITING_PAYMENT';
    doc.paymentStatus = 'UNPAID';
    doc.timeline.push({ status: 'AWAITING_PAYMENT', note: `Final fee confirmed: ${fee.toFixed(2)}`, byRole: 'operator', byName: req.user.name });
    await doc.save();
    await notify(doc.customer, {
      title: 'Payment due',
      message: `${doc.requestNumber}: your final collection fee is ${fee.toFixed(2)}. Please complete the payment.`,
      type: 'payment',
      link: `/dashboard/requests/${doc._id}`,
    });
    res.json({ success: true, message: 'Final fee confirmed', data: doc });
  })
);

/* ---------- Recycling ---------- */
router.get(
  '/recycling',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parseListQuery(req.query, { sortable: { createdAt: 'createdAt', paid: 'paidAt', weight: 'totalActualWeight' }, defaultSort: '-paid' });
    const tab = String(req.query.tab || 'pending');
    const filter = { operator: req.user._id, status: tab === 'completed' ? 'COMPLETED' : 'PAID' };
    if (req.query.q) filter.requestNumber = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 40)), 'i');
    const [data, total] = await Promise.all([CollectionRequest.find(filter).sort(sort).skip(skip).limit(limit).lean(), CollectionRequest.countDocuments(filter)]);
    res.json({ success: true, data, meta: pageMeta(total, page, limit) });
  })
);

const recyclingSchema = z.object({
  items: z
    .array(
      z.object({
        categoryId: z.string().refine(isObjectId, 'Invalid category'),
        recyclableWeight: z.coerce.number({ error: 'Recyclable weight must be a number' }).min(0, 'Recyclable weight cannot be negative'),
        nonRecyclableWeight: z.coerce.number({ error: 'Non-recyclable weight must be a number' }).min(0, 'Non-recyclable weight cannot be negative'),
        recyclingCenterId: z.string().refine(isObjectId, 'Invalid recycling center').optional().or(z.literal('')),
        notes: z.string().trim().max(400).optional().default(''),
      })
    )
    .min(1),
});

router.post(
  '/requests/:id/recycling',
  validate(recyclingSchema),
  asyncHandler(async (req, res) => {
    const doc = await CollectionRequest.findOne({ ...mine(req, idParam(req)), status: 'PAID' });
    if (!doc) throw conflict('Recycling can only be recorded for paid requests assigned to you');

    const centerIds = [...new Set(req.body.items.map((i) => i.recyclingCenterId).filter(Boolean))];
    const centers = centerIds.length ? await RecyclingCenter.find({ _id: { $in: centerIds }, isActive: true }).lean() : [];
    if (centers.length !== centerIds.length) throw badRequest('Selected recycling center is not active');

    const seen = new Set();
    for (const row of req.body.items) {
      if (seen.has(row.categoryId)) throw badRequest('Duplicate category in recycling data');
      seen.add(row.categoryId);
      const item = doc.items.find((i) => String(i.category) === row.categoryId);
      if (!item) throw badRequest('Category does not belong to this request');
      const sum = round3(row.recyclableWeight + row.nonRecyclableWeight);
      if (Math.abs(sum - round3(item.actualWeight)) > 0.001) {
        throw badRequest(`${item.categoryName}: recyclable + non-recyclable (${sum} kg) must equal collected weight (${item.actualWeight} kg)`);
      }
      const center = centers.find((c) => String(c._id) === row.recyclingCenterId);
      item.recyclableWeight = round3(row.recyclableWeight);
      item.nonRecyclableWeight = round3(row.nonRecyclableWeight);
      item.recyclingCenter = center?._id || null;
      item.recyclingCenterName = center?.name || '';
      item.processingNotes = row.notes;
      item.processingStatus = 'PROCESSED';
      item.processedAt = new Date();
    }
    doc.timeline.push({ status: 'PAID', note: `Recycling recorded for ${req.body.items.length} categor${req.body.items.length > 1 ? 'ies' : 'y'}`, byRole: 'operator', byName: req.user.name });
    await doc.save();
    res.json({ success: true, message: 'Recycling information saved', data: doc });
  })
);

router.post(
  '/requests/:id/complete',
  asyncHandler(async (req, res) => {
    const doc = await CollectionRequest.findOne({ ...mine(req, idParam(req)), status: 'PAID' });
    if (!doc) throw conflict('Only paid requests assigned to you can be completed');
    const pending = doc.items.filter((i) => i.processingStatus !== 'PROCESSED');
    if (pending.length) throw badRequest(`Process all categories first (pending: ${pending.map((p) => p.categoryName).join(', ')})`);
    doc.status = 'COMPLETED';
    doc.completedAt = new Date();
    doc.timeline.push({ status: 'COMPLETED', note: 'Waste processing finished', byRole: 'operator', byName: req.user.name });
    await doc.save();
    await notify(doc.customer, {
      title: 'Collection completed',
      message: `${doc.requestNumber} is complete. See your recycling summary.`,
      type: 'recycling',
      link: `/dashboard/requests/${doc._id}`,
    });
    await notifyAdmins({ title: 'Request completed', message: `${doc.requestNumber} was completed by ${req.user.name}.`, type: 'recycling', link: `/admin/requests?q=${doc.requestNumber}` });
    res.json({ success: true, message: 'Request completed', data: doc });
  })
);

export default router;
