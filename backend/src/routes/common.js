import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AuthUser, Notification } from '../models/index.js';
import { asyncHandler, badRequest, forbidden, notFound } from '../lib/errors.js';
import { ALLOWED_MIME, MAX_BYTES, storeImage } from '../lib/upload.js';
import { isObjectId } from '../lib/utils.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) return cb(badRequest('Only JPG, PNG or WEBP images are allowed'));
    cb(null, true);
  },
});

/* ---------------- profile ---------------- */
const phoneRe = /^\+?[0-9][0-9\s-]{6,17}$/;
const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  phone: z.string().trim().regex(phoneRe, 'Enter a valid phone number'),
  image: z.string().url('Invalid image URL').or(z.literal('')).optional(),
});

const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email, phone: u.phone || '', image: u.image || '', role: u.role || 'customer', createdAt: u.createdAt });

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const u = await AuthUser.findById(req.user.id).lean();
    res.json({ success: true, data: publicUser(u) });
  })
);

// Role / email are intentionally NOT updatable here – users can never change their own role.
router.patch(
  '/me',
  authenticate,
  validate(profileSchema),
  asyncHandler(async (req, res) => {
    const set = { name: req.body.name, phone: req.body.phone, updatedAt: new Date() };
    if (req.body.image !== undefined) set.image = req.body.image || null;
    const u = await AuthUser.findByIdAndUpdate(req.user.id, { $set: set }, { new: true, strict: false }).lean();
    res.json({ success: true, message: 'Profile updated', data: publicUser(u) });
  })
);

/* ---------------- notifications ---------------- */
router.get(
  '/notifications',
  authenticate,
  asyncHandler(async (req, res) => {
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 20);
    const [data, unread] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(limit).lean(),
      Notification.countDocuments({ user: req.user._id, isRead: false }),
    ]);
    res.json({ success: true, data, unread });
  })
);

router.post(
  '/notifications/read-all',
  authenticate,
  asyncHandler(async (req, res) => {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { $set: { isRead: true } });
    res.json({ success: true });
  })
);

router.patch(
  '/notifications/:id/read',
  authenticate,
  asyncHandler(async (req, res) => {
    if (!isObjectId(req.params.id)) throw badRequest('Invalid id');
    const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: { isRead: true } }, { new: true });
    if (!n) throw notFound('Notification not found');
    res.json({ success: true, data: n });
  })
);

/* ---------------- image upload ---------------- */
const FOLDER_ROLES = {
  categories: ['admin'],
  profiles: ['admin', 'operator', 'customer'],
  waste: ['customer'],
  proofs: ['operator'],
};

router.post(
  '/upload',
  authenticate,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const folder = String(req.body.folder || 'profiles');
    if (!FOLDER_ROLES[folder]) throw badRequest('Unknown upload folder');
    if (!FOLDER_ROLES[folder].includes(req.user.role)) throw forbidden('You cannot upload to this folder');
    if (!req.file) throw badRequest('Image file is required');
    const stored = await storeImage(req.file.buffer, req.file.mimetype, folder);
    res.status(201).json({ success: true, data: stored });
  })
);

export default router;
