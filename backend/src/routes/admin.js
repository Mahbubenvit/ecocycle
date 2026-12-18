import { Router } from 'express';
import { z } from 'zod';
import { adminOnly } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Area, AuthUser, Category, CollectionRequest, Payment, RecyclingCenter } from '../models/index.js';
import { asyncHandler, badRequest, conflict, notFound } from '../lib/errors.js';
import { notify } from '../lib/notify.js';
import { adminStats } from '../lib/stats.js';
import { createUserWithPassword, deleteAuthUser, revokeSessions } from '../lib/authAdmin.js';
import { PAYMENT_STATUSES, PRE_COLLECTION, REQUEST_STATUSES, escapeRegex, isObjectId, pageMeta, parseListQuery, slugify, toObjectId } from '../lib/utils.js';

const router = Router();
router.use(adminOnly);

const oid = (req) => toObjectId(req.params.id);
const bool = (v) => (v === 'true' ? true : v === 'false' ? false : undefined);

router.get(
  '/stats',
  asyncHandler(async (req, res) => res.json({ success: true, data: await adminStats() }))
);

/* =============== CATEGORIES =============== */
const categorySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(500),
  image: z.string().url('A category image is required'),
  imagePublicId: z.string().optional(),
  pricePerKg: z.coerce.number({ error: 'Price must be a number' }).min(0.01, 'Price must be greater than 0').max(10000),
  acceptedExamples: z.array(z.string().trim().min(1).max(60)).max(15).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

async function uniqueSlug(name, ignoreId) {
  const base = slugify(name) || 'category';
  let slug = base;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await Category.exists({ slug, ...(ignoreId ? { _id: { $ne: ignoreId } } : {}) })) slug = `${base}-${++n}`;
  return slug;
}

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parseListQuery(req.query, { sortable: { createdAt: 'createdAt', name: 'name', price: 'pricePerKg' }, defaultSort: 'name' });
    const filter = {};
    if (req.query.q) filter.name = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 60)), 'i');
    const active = bool(req.query.active);
    if (active !== undefined) filter.isActive = active;
    const [data, total] = await Promise.all([Category.find(filter).sort(sort).skip(skip).limit(limit).lean(), Category.countDocuments(filter)]);
    const usage = await CollectionRequest.aggregate([{ $unwind: '$items' }, { $match: { 'items.category': { $in: data.map((d) => d._id) } } }, { $group: { _id: '$items.category', n: { $sum: 1 } } }]);
    const uMap = new Map(usage.map((u) => [String(u._id), u.n]));
    res.json({ success: true, data: data.map((d) => ({ ...d, usedInRequests: uMap.get(String(d._id)) || 0 })), meta: pageMeta(total, page, limit) });
  })
);

router.get(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const c = await Category.findById(oid(req)).lean();
    if (!c) throw notFound('Category not found');
    const used = await CollectionRequest.countDocuments({ 'items.category': c._id });
    res.json({ success: true, data: { ...c, usedInRequests: used } });
  })
);

router.post(
  '/categories',
  validate(categorySchema),
  asyncHandler(async (req, res) => {
    if (await Category.exists({ name: new RegExp(`^${escapeRegex(req.body.name)}$`, 'i') })) throw conflict('A category with this name already exists');
    const c = await Category.create({ ...req.body, slug: await uniqueSlug(req.body.name) });
    res.status(201).json({ success: true, message: 'Category created', data: c });
  })
);

router.put(
  '/categories/:id',
  validate(categorySchema.partial()),
  asyncHandler(async (req, res) => {
    const id = oid(req);
    const body = { ...req.body };
    if (body.name) {
      if (await Category.exists({ _id: { $ne: id }, name: new RegExp(`^${escapeRegex(body.name)}$`, 'i') })) throw conflict('A category with this name already exists');
      body.slug = await uniqueSlug(body.name, id);
    }
    // Existing requests keep their saved price/name snapshot – only the catalogue changes.
    const c = await Category.findByIdAndUpdate(id, { $set: body }, { new: true, runValidators: true });
    if (!c) throw notFound('Category not found');
    res.json({ success: true, message: 'Category updated', data: c });
  })
);

router.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const id = oid(req);
    const c = await Category.findById(id);
    if (!c) throw notFound('Category not found');
    if (await CollectionRequest.exists({ 'items.category': id })) {
      c.isActive = false;
      await c.save();
      return res.json({ success: true, deactivated: true, message: 'Category is used in collection records, so it was deactivated instead of deleted' });
    }
    await c.deleteOne();
    res.json({ success: true, deleted: true, message: 'Category deleted' });
  })
);

/* =============== AREAS =============== */
const areaSchema = z.object({
  name: z.string().trim().min(2, 'Area name is required').max(80),
  city: z.string().trim().min(2, 'City / district is required').max(80),
  description: z.string().trim().max(300).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

router.get(
  '/areas',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parseListQuery(req.query, { sortable: { createdAt: 'createdAt', name: 'name', city: 'city' }, defaultSort: 'name' });
    const filter = {};
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 60)), 'i');
      filter.$or = [{ name: rx }, { city: rx }];
    }
    const active = bool(req.query.active);
    if (active !== undefined) filter.isActive = active;
    const [data, total] = await Promise.all([Area.find(filter).sort(sort).skip(skip).limit(limit).lean(), Area.countDocuments(filter)]);
    const usage = await CollectionRequest.aggregate([{ $match: { 'pickup.area': { $in: data.map((d) => d._id) } } }, { $group: { _id: '$pickup.area', n: { $sum: 1 } } }]);
    const uMap = new Map(usage.map((u) => [String(u._id), u.n]));
    res.json({ success: true, data: data.map((d) => ({ ...d, usedInRequests: uMap.get(String(d._id)) || 0 })), meta: pageMeta(total, page, limit) });
  })
);

router.post(
  '/areas',
  validate(areaSchema),
  asyncHandler(async (req, res) => {
    if (await Area.exists({ name: new RegExp(`^${escapeRegex(req.body.name)}$`, 'i'), city: new RegExp(`^${escapeRegex(req.body.city)}$`, 'i') })) throw conflict('This area already exists');
    res.status(201).json({ success: true, message: 'Area created', data: await Area.create(req.body) });
  })
);

router.put(
  '/areas/:id',
  validate(areaSchema.partial()),
  asyncHandler(async (req, res) => {
    const a = await Area.findByIdAndUpdate(oid(req), { $set: req.body }, { new: true, runValidators: true });
    if (!a) throw notFound('Area not found');
    res.json({ success: true, message: 'Area updated', data: a });
  })
);

router.delete(
  '/areas/:id',
  asyncHandler(async (req, res) => {
    const id = oid(req);
    const a = await Area.findById(id);
    if (!a) throw notFound('Area not found');
    if (await CollectionRequest.exists({ 'pickup.area': id })) {
      a.isActive = false;
      await a.save();
      return res.json({ success: true, deactivated: true, message: 'Area has collection records, so it was deactivated instead of deleted' });
    }
    await a.deleteOne();
    res.json({ success: true, deleted: true, message: 'Area deleted' });
  })
);

/* =============== RECYCLING CENTERS (small support CRUD) =============== */
router.get(
  '/centers',
  asyncHandler(async (req, res) => res.json({ success: true, data: await RecyclingCenter.find().sort({ name: 1 }).lean() }))
);
router.post(
  '/centers',
  validate(z.object({ name: z.string().trim().min(2).max(100), address: z.string().trim().max(200).optional().default(''), isActive: z.boolean().optional().default(true) })),
  asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await RecyclingCenter.create(req.body) }))
);
router.put(
  '/centers/:id',
  validate(z.object({ name: z.string().trim().min(2).max(100), address: z.string().trim().max(200), isActive: z.boolean() }).partial()),
  asyncHandler(async (req, res) => {
    const c = await RecyclingCenter.findByIdAndUpdate(oid(req), { $set: req.body }, { new: true });
    if (!c) throw notFound('Center not found');
    res.json({ success: true, data: c });
  })
);

/* =============== OPERATORS =============== */
const phoneRe = /^\+?[0-9][0-9\s-]{6,17}$/;
const operatorCreate = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  phone: z.string().trim().regex(phoneRe, 'Enter a valid phone number'),
  password: z
    .string()
    .min(8, 'Temporary password must be at least 8 characters')
    .max(64)
    .regex(/[A-Za-z]/, 'Include at least one letter')
    .regex(/[0-9]/, 'Include at least one number'),
  image: z.string().url().optional().or(z.literal('')),
});
const operatorUpdate = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().regex(phoneRe, 'Enter a valid phone number').optional(),
  image: z.string().url().optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});

const opView = (u, stats = {}) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  phone: u.phone || '',
  image: u.image || '',
  isActive: u.isActive !== false,
  createdAt: u.createdAt,
  assigned: stats.assigned || 0,
  active: stats.active || 0,
  completed: stats.completed || 0,
  collectedWeight: Math.round((stats.weight || 0) * 100) / 100,
});

async function operatorStatsMap(ids) {
  const rows = await CollectionRequest.aggregate([
    { $match: { operator: { $in: ids } } },
    {
      $group: {
        _id: '$operator',
        assigned: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
        active: { $sum: { $cond: [{ $in: ['$status', ['APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID']] }, 1, 0] } },
        weight: { $sum: '$totalActualWeight' },
      },
    },
  ]);
  return new Map(rows.map((r) => [String(r._id), r]));
}

router.get(
  '/operators',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parseListQuery(req.query, { sortable: { createdAt: 'createdAt', name: 'name' }, defaultSort: '-createdAt' });
    const filter = { role: 'operator' };
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 60)), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
    }
    const active = bool(req.query.active);
    if (active !== undefined) filter.isActive = active;
    const [users, total] = await Promise.all([AuthUser.find(filter).sort(sort).skip(skip).limit(limit).lean(), AuthUser.countDocuments(filter)]);
    const stats = await operatorStatsMap(users.map((u) => u._id));
    res.json({ success: true, data: users.map((u) => opView(u, stats.get(String(u._id)))), meta: pageMeta(total, page, limit) });
  })
);

// light list for the assignment dropdown (active operators only)
router.get(
  '/operators-active',
  asyncHandler(async (req, res) => {
    const users = await AuthUser.find({ role: 'operator', isActive: { $ne: false } }).sort({ name: 1 }).lean();
    const stats = await operatorStatsMap(users.map((u) => u._id));
    res.json({ success: true, data: users.map((u) => opView(u, stats.get(String(u._id)))) });
  })
);

router.get(
  '/operators/:id',
  asyncHandler(async (req, res) => {
    const id = oid(req);
    const u = await AuthUser.findOne({ _id: id, role: 'operator' }).lean();
    if (!u) throw notFound('Operator not found');
    const stats = await operatorStatsMap([u._id]);
    const requests = await CollectionRequest.find({ operator: id }).sort({ createdAt: -1 }).limit(20).select('requestNumber status customerSnapshot.name pickup.areaName totalActualWeight createdAt').lean();
    res.json({ success: true, data: { ...opView(u, stats.get(String(u._id))), requests } });
  })
);

router.post(
  '/operators',
  validate(operatorCreate),
  asyncHandler(async (req, res) => {
    const user = await createUserWithPassword({ ...req.body, role: 'operator' });
    res.status(201).json({ success: true, message: 'Operator account created', data: opView({ ...user, _id: user.id }) });
  })
);

router.put(
  '/operators/:id',
  validate(operatorUpdate),
  asyncHandler(async (req, res) => {
    const id = oid(req);
    const set = { ...req.body, updatedAt: new Date() };
    if (set.image === '') set.image = null;
    const u = await AuthUser.findOneAndUpdate({ _id: id, role: 'operator' }, { $set: set }, { new: true, strict: false }).lean();
    if (!u) throw notFound('Operator not found');
    if (req.body.isActive === false) await revokeSessions(id);
    res.json({ success: true, message: 'Operator updated', data: opView(u) });
  })
);

router.delete(
  '/operators/:id',
  asyncHandler(async (req, res) => {
    const id = oid(req);
    const u = await AuthUser.findOne({ _id: id, role: 'operator' });
    if (!u) throw notFound('Operator not found');
    if (await CollectionRequest.exists({ operator: id })) {
      await AuthUser.updateOne({ _id: id }, { $set: { isActive: false } });
      await revokeSessions(id);
      return res.json({ success: true, deactivated: true, message: 'Operator has collection records, so the account was deactivated instead of deleted' });
    }
    await deleteAuthUser(id);
    res.json({ success: true, deleted: true, message: 'Operator deleted' });
  })
);

/* =============== CUSTOMERS (read only) =============== */
router.get(
  '/customers',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parseListQuery(req.query, { sortable: { createdAt: 'createdAt', name: 'name' } });
    const filter = { role: 'customer' };
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 60)), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }
    const [users, total] = await Promise.all([AuthUser.find(filter).sort(sort).skip(skip).limit(limit).lean(), AuthUser.countDocuments(filter)]);
    res.json({ success: true, data: users.map((u) => ({ id: String(u._id), name: u.name, email: u.email, phone: u.phone || '', createdAt: u.createdAt })), meta: pageMeta(total, page, limit) });
  })
);

/* =============== REQUESTS =============== */
router.get(
  '/requests',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sort } = parseListQuery(req.query, { sortable: { createdAt: 'createdAt', date: 'pickup.preferredDate', fee: 'estimatedFee', status: 'status' } });
    const filter = {};
    if (req.query.status && REQUEST_STATUSES.includes(String(req.query.status))) filter.status = req.query.status;
    if (req.query.paymentStatus && PAYMENT_STATUSES.includes(String(req.query.paymentStatus))) filter.paymentStatus = req.query.paymentStatus;
    if (req.query.operatorId && isObjectId(req.query.operatorId)) filter.operator = req.query.operatorId;
    if (req.query.areaId && isObjectId(req.query.areaId)) filter['pickup.area'] = req.query.areaId;
    if (req.query.q) {
      const rx = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 40)), 'i');
      filter.$or = [{ requestNumber: rx }, { 'customerSnapshot.name': rx }];
    }
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(String(req.query.from));
      if (req.query.to) filter.createdAt.$lte = new Date(`${String(req.query.to)}T23:59:59.999Z`);
    }
    const [data, total] = await Promise.all([CollectionRequest.find(filter).sort(sort).skip(skip).limit(limit).lean(), CollectionRequest.countDocuments(filter)]);
    res.json({ success: true, data, meta: pageMeta(total, page, limit) });
  })
);

router.get(
  '/requests/:id',
  asyncHandler(async (req, res) => {
    const doc = await CollectionRequest.findById(oid(req)).lean();
    if (!doc) throw notFound('Request not found');
    const payments = await Payment.find({ request: doc._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, data: { ...doc, payments } });
  })
);

async function activeOperator(operatorId) {
  if (!isObjectId(operatorId)) throw badRequest('Select an operator');
  const op = await AuthUser.findOne({ _id: operatorId, role: 'operator', isActive: { $ne: false } }).lean();
  if (!op) throw badRequest('Selected operator is not active');
  return op;
}

router.post(
  '/requests/:id/approve',
  validate(z.object({ operatorId: z.string().min(1, 'Select an operator'), note: z.string().trim().max(300).optional().default('') })),
  asyncHandler(async (req, res) => {
    const op = await activeOperator(req.body.operatorId);
    const doc = await CollectionRequest.findOneAndUpdate(
      { _id: oid(req), status: 'REQUESTED' },
      {
        $set: { status: 'APPROVED', operator: op._id, operatorSnapshot: { name: op.name, email: op.email, phone: op.phone || '' } },
        $push: { timeline: { status: 'APPROVED', note: `Approved and assigned to ${op.name}${req.body.note ? ` – ${req.body.note}` : ''}`, byRole: 'admin', byName: req.user.name } },
      },
      { new: true }
    );
    if (!doc) throw conflict('Only requests in REQUESTED status can be approved');
    await notify(doc.customer, { title: 'Request approved', message: `${doc.requestNumber} was approved. ${op.name} will schedule your pickup.`, type: 'request', link: `/dashboard/requests/${doc._id}` });
    await notify(op._id, { title: 'New request assigned', message: `${doc.requestNumber} (${doc.pickup.areaName}) has been assigned to you.`, type: 'request', link: `/operator/requests/${doc._id}` });
    res.json({ success: true, message: 'Request approved and operator assigned', data: doc });
  })
);

router.post(
  '/requests/:id/reassign',
  validate(z.object({ operatorId: z.string().min(1, 'Select an operator') })),
  asyncHandler(async (req, res) => {
    const op = await activeOperator(req.body.operatorId);
    const before = await CollectionRequest.findById(oid(req));
    if (!before) throw notFound('Request not found');
    if (!['APPROVED', 'SCHEDULED'].includes(before.status)) throw conflict('Operators can only be reassigned before collection starts');
    if (String(before.operator) === String(op._id)) throw badRequest('This operator is already assigned');
    const oldOperator = before.operator;
    const doc = await CollectionRequest.findOneAndUpdate(
      { _id: before._id, status: { $in: ['APPROVED', 'SCHEDULED'] } },
      {
        // reassigning clears a previous schedule: the new operator confirms their own
        $set: { operator: op._id, operatorSnapshot: { name: op.name, email: op.email, phone: op.phone || '' }, status: 'APPROVED' },
        $unset: { schedule: '' },
        $push: { timeline: { status: 'APPROVED', note: `Reassigned to ${op.name}`, byRole: 'admin', byName: req.user.name } },
      },
      { new: true }
    );
    if (!doc) throw conflict('Request state changed, please retry');
    await notify(op._id, { title: 'New request assigned', message: `${doc.requestNumber} has been assigned to you.`, type: 'request', link: `/operator/requests/${doc._id}` });
    if (oldOperator) await notify(oldOperator, { title: 'Request reassigned', message: `${doc.requestNumber} was reassigned to another operator.`, type: 'request', link: '/operator/requests' });
    await notify(doc.customer, { title: 'Operator changed', message: `${doc.requestNumber} is now handled by ${op.name}.`, type: 'request', link: `/dashboard/requests/${doc._id}` });
    res.json({ success: true, message: 'Operator reassigned', data: doc });
  })
);

router.post(
  '/requests/:id/reject',
  validate(z.object({ reason: z.string().trim().min(5, 'Please give a rejection reason (min 5 characters)').max(400) })),
  asyncHandler(async (req, res) => {
    const doc = await CollectionRequest.findOneAndUpdate(
      { _id: oid(req), status: { $in: PRE_COLLECTION } },
      {
        $set: { status: 'REJECTED', rejectionReason: req.body.reason },
        $push: { timeline: { status: 'REJECTED', note: req.body.reason, byRole: 'admin', byName: req.user.name } },
      },
      { new: true }
    );
    if (!doc) throw conflict('Requests can only be rejected before collection starts');
    await notify(doc.customer, { title: 'Request rejected', message: `${doc.requestNumber} was rejected: ${req.body.reason}`, type: 'request', link: `/dashboard/requests/${doc._id}` });
    if (doc.operator) await notify(doc.operator, { title: 'Request rejected', message: `${doc.requestNumber} was rejected by admin.`, type: 'request', link: '/operator/requests' });
    res.json({ success: true, message: 'Request rejected', data: doc });
  })
);

router.post(
  '/requests/:id/cancel',
  validate(z.object({ reason: z.string().trim().max(300).optional().default('Cancelled by admin') })),
  asyncHandler(async (req, res) => {
    const doc = await CollectionRequest.findOneAndUpdate(
      { _id: oid(req), status: { $in: PRE_COLLECTION } },
      {
        $set: { status: 'CANCELLED', cancelReason: req.body.reason },
        $push: { timeline: { status: 'CANCELLED', note: req.body.reason, byRole: 'admin', byName: req.user.name } },
      },
      { new: true }
    );
    if (!doc) throw conflict('Requests can only be cancelled before collection starts');
    await notify(doc.customer, { title: 'Request cancelled', message: `${doc.requestNumber} was cancelled by admin.`, type: 'request', link: `/dashboard/requests/${doc._id}` });
    if (doc.operator) await notify(doc.operator, { title: 'Request cancelled', message: `${doc.requestNumber} was cancelled.`, type: 'request', link: '/operator/requests' });
    res.json({ success: true, message: 'Request cancelled', data: doc });
  })
);

router.delete(
  '/requests/:id',
  asyncHandler(async (req, res) => {
    const id = oid(req);
    const doc = await CollectionRequest.findById(id);
    if (!doc) throw notFound('Request not found');
    const hasCollection = doc.collectedAt || doc.items.some((i) => i.actualWeight != null);
    const hasPayment = await Payment.exists({ request: id });
    if (hasCollection || hasPayment || !['REQUESTED', 'REJECTED', 'CANCELLED'].includes(doc.status)) {
      throw conflict('Requests containing collection or payment records cannot be deleted');
    }
    await doc.deleteOne();
    res.json({ success: true, message: 'Request deleted' });
  })
);

export default router;
