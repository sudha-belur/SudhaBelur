import { Router } from 'express';
import { AVAILABILITY_VALUES, CATEGORY_VALUES } from '../../config/constants.js';
import { productService } from './productService.js';
import { validationError } from '../../utils/errors.js';

export const publicProductRouter = Router();

publicProductRouter.get('/categories', (req, res) => {
  res.status(200).json({ categories: productService.getCategories() });
});

publicProductRouter.get('/products', async (req, res, next) => {
  try {
    const category = req.query.category ? String(req.query.category).trim() : undefined;
    const availability = req.query.availability ? String(req.query.availability).trim() : undefined;
    const search = req.query.search ? String(req.query.search).trim().slice(0, 100) : undefined;
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(String(req.query.limit || '12'), 10) || 12));

    if (category && !CATEGORY_VALUES.includes(category)) {
      throw validationError('Invalid category filter.', { category: 'Unknown category.' });
    }
    if (availability && !AVAILABILITY_VALUES.includes(availability)) {
      throw validationError('Invalid availability filter.', { availability: 'Invalid availability.' });
    }

    const result = await productService.listPublic({ category, availability, search, page, limit });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

publicProductRouter.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await productService.getPublicBySlug(String(req.params.slug).trim());
    res.status(200).json({ product });
  } catch (err) {
    next(err);
  }
});
