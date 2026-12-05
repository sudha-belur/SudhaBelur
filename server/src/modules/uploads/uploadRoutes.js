import { Router } from 'express';
import multer from 'multer';
import { UPLOAD_POLICY } from '../../config/constants.js';
import { db } from '../../database/index.js';
import { requireAdmin } from '../../middleware/auth.js';
import { notFoundError, validationError } from '../../utils/errors.js';
import {
  addProductImageSchema,
  reorderImagesSchema,
  uploadSignatureSchema,
} from '../../validators/productValidators.js';
import {
  createSignedUploadParams,
  deleteRemoteOrLocalAsset,
  saveLocalUploadedImage,
} from './cloudinaryService.js';

export const adminUploadRouter = Router();

const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: UPLOAD_POLICY.maxFileSizeBytes,
    files: 1,
  },
});

adminUploadRouter.use(requireAdmin);

adminUploadRouter.post('/uploads/signature', async (req, res, next) => {
  try {
    const body = uploadSignatureSchema.parse(req.body);
    const product = await db.getProductById(body.product_id);
    if (!product) {
      throw notFoundError('Product not found.');
    }
    if (product.images.length >= UPLOAD_POLICY.maxImagesPerProduct) {
      throw validationError(
        `A product can have at most ${UPLOAD_POLICY.maxImagesPerProduct} images.`,
        { images: 'Maximum image limit reached for this product.' }
      );
    }
    const payload = createSignedUploadParams(product.id);
    res.status(200).json(payload);
  } catch (err) {
    next(err);
  }
});

adminUploadRouter.post('/uploads/local', uploadMiddleware.single('file'), async (req, res, next) => {
  try {
    const productId = String(req.body?.product_id || '').trim();
    if (!productId) {
      throw validationError('Product ID is required for upload.', { product_id: 'Product ID is required.' });
    }
    const product = await db.getProductById(productId);
    if (!product) {
      throw notFoundError('Product not found.');
    }
    if (!req.file?.buffer) {
      throw validationError('Image file is required.', { file: 'Select an image to upload.' });
    }
    if (product.images.length >= UPLOAD_POLICY.maxImagesPerProduct) {
      throw validationError(
        `A product can have at most ${UPLOAD_POLICY.maxImagesPerProduct} images.`,
        { file: 'Maximum image limit reached for this product.' }
      );
    }
    const saved = await saveLocalUploadedImage({ productId, buffer: req.file.buffer });
    res.status(201).json(saved);
  } catch (err) {
    next(err);
  }
});

adminUploadRouter.post('/products/:id/images', async (req, res, next) => {
  try {
    const product = await db.getProductById(req.params.id);
    if (!product) {
      throw notFoundError('Product not found.');
    }
    if (product.images.length >= UPLOAD_POLICY.maxImagesPerProduct) {
      throw validationError(
        `A product can have at most ${UPLOAD_POLICY.maxImagesPerProduct} images.`,
        { images: 'Maximum image limit reached for this product.' }
      );
    }
    const body = addProductImageSchema.parse(req.body);
    const created = await db.addProductImage(product.id, body, req.admin.id);
    res.status(201).json({ image: created });
  } catch (err) {
    next(err);
  }
});

adminUploadRouter.patch('/products/:id/images/reorder', async (req, res, next) => {
  try {
    const product = await db.getProductById(req.params.id);
    if (!product) {
      throw notFoundError('Product not found.');
    }
    const body = reorderImagesSchema.parse(req.body);
    const existingIds = new Set(product.images.map((i) => i.id));
    for (const imgId of body.image_ids) {
      if (!existingIds.has(imgId)) {
        throw validationError('One or more image IDs do not belong to this product.', {
          image_ids: 'Invalid image ID list.',
        });
      }
    }
    const images = await db.reorderProductImages(product.id, body.image_ids, req.admin.id);
    res.status(200).json({ images });
  } catch (err) {
    next(err);
  }
});

adminUploadRouter.delete('/products/:id/images/:imageId', async (req, res, next) => {
  try {
    const existing = await db.getProductImage(req.params.id, req.params.imageId);
    if (!existing) {
      throw notFoundError('Product image not found.');
    }

    // Attempt asset removal first (or enqueue retry on failure) before dropping DB reference (§12.4)
    const cleanup = await deleteRemoteOrLocalAsset(existing.cloudinary_public_id);
    await db.deleteProductImageRow(req.params.id, req.params.imageId, req.admin.id);

    res.status(200).json({
      deleted: true,
      asset_cleanup_ok: cleanup.ok,
    });
  } catch (err) {
    next(err);
  }
});
