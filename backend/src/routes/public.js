import { Router } from 'express';
import { Area, Category } from '../models/index.js';
import { asyncHandler, notFound } from '../lib/errors.js';
import { escapeRegex, isObjectId } from '../lib/utils.js';

const router = Router();

// Only ACTIVE categories are ever exposed publicly
router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const filter = { isActive: true };
    if (req.query.q) filter.name = new RegExp(escapeRegex(String(req.query.q).slice(0, 60)), 'i');
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 100);
    const data = await Category.find(filter).sort({ name: 1 }).limit(limit).lean();
    res.json({ success: true, data });
  })
);

router.get(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const cat = await Category.findOne(isObjectId(id) ? { _id: id, isActive: true } : { slug: id, isActive: true }).lean();
    if (!cat) throw notFound('Category not found');
    res.json({ success: true, data: cat });
  })
);

router.get(
  '/areas',
  asyncHandler(async (req, res) => {
    const data = await Area.find({ isActive: true }).sort({ city: 1, name: 1 }).lean();
    res.json({ success: true, data });
  })
);

export default router;
