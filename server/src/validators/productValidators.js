import { z } from 'zod';
import { AVAILABILITY_VALUES, CATEGORY_VALUES, UPLOAD_POLICY } from '../config/constants.js';

const optionalPriceSchema = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    return Number(trimmed);
  }
  return val;
}, z.number({ invalid_type_error: 'Enter a valid numeric price or leave it blank.' }).finite().min(0, 'Price cannot be negative.').max(9999999.99, 'Price exceeds maximum allowed value.').nullable());

export const createProductSchema = z.object({
  name: z.string({ required_error: 'Product name is required.' }).trim().min(2, 'Product name must be at least 2 characters.').max(160, 'Product name must be at most 160 characters.'),
  category: z.enum(CATEGORY_VALUES, {
    errorMap: () => ({ message: 'Select one of the seven supported clothing categories.' }),
  }),
  description: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().trim().max(2500, 'Description must be at most 2500 characters.').nullable().optional()
  ),
  price: optionalPriceSchema.optional().default(null),
  availability: z.enum(AVAILABILITY_VALUES, {
    errorMap: () => ({ message: 'Availability must be either available or unavailable.' }),
  }),
  is_published: z.boolean().optional().default(true),
  sort_order: z.coerce.number().int().min(0).max(99999).optional().default(0),
});

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(2, 'Product name must be at least 2 characters.').max(160).optional(),
    category: z
      .enum(CATEGORY_VALUES, {
        errorMap: () => ({ message: 'Select one of the seven supported clothing categories.' }),
      })
      .optional(),
    description: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
      z.string().trim().max(2500).nullable().optional()
    ),
    price: optionalPriceSchema.optional(),
    availability: z.enum(AVAILABILITY_VALUES).optional(),
    is_published: z.boolean().optional(),
    sort_order: z.coerce.number().int().min(0).max(99999).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const uploadSignatureSchema = z.object({
  product_id: z.string().uuid('Valid product ID is required.'),
  mime_type: z.enum(UPLOAD_POLICY.allowedMimeTypes, {
    errorMap: () => ({ message: 'Only JPEG, PNG, and WebP images are supported.' }),
  }),
  file_size: z.coerce
    .number()
    .int()
    .positive('File size must be positive.')
    .max(UPLOAD_POLICY.maxFileSizeBytes, 'Image size must not exceed 8 MB.'),
});

export const addProductImageSchema = z.object({
  cloudinary_public_id: z.string().trim().min(3).max(250),
  image_url: z.string().trim().min(1).max(1000).refine(
    (u) => u.startsWith('https://') || u.startsWith('/uploads/') || u.startsWith('/images/'),
    'Invalid image URL.'
  ),
  alt_text: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().trim().max(250).nullable().optional()
  ),
});

export const reorderImagesSchema = z.object({
  image_ids: z.array(z.string().uuid()).min(1, 'Provide at least one image ID.'),
});
