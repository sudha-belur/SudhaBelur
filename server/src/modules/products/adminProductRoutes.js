import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth.js';
import { createProductSchema, updateProductSchema } from '../../validators/productValidators.js';
import { productService } from './productService.js';

export const adminProductRouter = Router();

adminProductRouter.use(requireAdmin);

adminProductRouter.get('/', async (req, res, next) => {
  try {
    const category = req.query.category ? String(req.query.category).trim() : undefined;
    const availability = req.query.availability ? String(req.query.availability).trim() : undefined;
    let published;
    if (req.query.published === 'true') published = true;
    if (req.query.published === 'false') published = false;
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '24'), 10) || 24));

    const result = await productService.listAdmin({ category, availability, published, page, limit });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

adminProductRouter.post('/', async (req, res, next) => {
  try {
    const body = createProductSchema.parse(req.body);
    const product = await productService.create(body, req.admin.id);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

adminProductRouter.get('/:id', async (req, res, next) => {
  try {
    const product = await productService.getAdminById(req.params.id);
    res.status(200).json({ product });
  } catch (err) {
    next(err);
  }
});

adminProductRouter.patch('/:id', async (req, res, next) => {
  try {
    const body = updateProductSchema.parse(req.body);
    const product = await productService.update(req.params.id, body, req.admin.id);
    res.status(200).json({ product });
  } catch (err) {
    next(err);
  }
});

adminProductRouter.delete('/:id', async (req, res, next) => {
  try {
    const summary = await productService.remove(req.params.id, req.admin.id);
    res.status(200).json(summary);
  } catch (err) {
    next(err);
  }
});
