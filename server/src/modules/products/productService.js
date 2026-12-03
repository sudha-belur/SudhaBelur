import crypto from 'node:crypto';
import { CATEGORIES, CATEGORY_MAP } from '../../config/constants.js';
import { db } from '../../database/index.js';
import { notFoundError } from '../../utils/errors.js';
import { slugify } from '../../utils/crypto.js';
import { deleteRemoteOrLocalAsset } from '../uploads/cloudinaryService.js';

function toPublicProductDto(product) {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category,
    category_label: CATEGORY_MAP[product.category]?.label || product.category,
    description: product.description ?? null,
    price: product.price === null || product.price === undefined ? null : Number(product.price),
    availability: product.availability,
    sort_order: product.sort_order,
    images: (product.images || []).map((img) => ({
      id: img.id,
      image_url: img.image_url,
      alt_text: img.alt_text || product.name,
      sort_order: img.sort_order,
    })),
  };
}

async function generateUniqueSlug(name, excludeId = null) {
  const base = slugify(name);
  let candidate = base;
  let counter = 2;
  while (await db.slugExists(candidate, excludeId)) {
    candidate = `${base}-${counter}`;
    counter += 1;
    if (counter > 20) {
      candidate = `${base}-${crypto.randomBytes(3).toString('hex')}`;
      break;
    }
  }
  return candidate;
}

export const productService = {
  getCategories() {
    return CATEGORIES;
  },

  async listPublic({ category, availability, search, page, limit }) {
    const result = await db.listPublicProducts({ category, availability, search, page, limit });
    return {
      items: result.items.map(toPublicProductDto),
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        total_pages: Math.max(1, Math.ceil(result.total / result.limit)),
      },
    };
  },

  async getPublicBySlug(slug) {
    const product = await db.getPublicProductBySlug(slug);
    if (!product) {
      throw notFoundError('Product not found.');
    }
    return toPublicProductDto(product);
  },

  async listAdmin({ category, availability, published, page, limit }) {
    const result = await db.listAdminProducts({ category, availability, published, page, limit });
    return {
      items: result.items.map((p) => ({
        ...p,
        category_label: CATEGORY_MAP[p.category]?.label || p.category,
      })),
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        total_pages: Math.max(1, Math.ceil(result.total / result.limit)),
      },
    };
  },

  async getAdminById(id) {
    const product = await db.getProductById(id);
    if (!product) {
      throw notFoundError('Product not found.');
    }
    return {
      ...product,
      category_label: CATEGORY_MAP[product.category]?.label || product.category,
    };
  },

  async create(data, adminUserId) {
    const slug = await generateUniqueSlug(data.name);
    const created = await db.createProduct({ ...data, slug }, adminUserId);
    return {
      ...created,
      category_label: CATEGORY_MAP[created.category]?.label || created.category,
    };
  },

  async update(id, patch, adminUserId) {
    const existing = await db.getProductById(id);
    if (!existing) {
      throw notFoundError('Product not found.');
    }
    const nextPatch = { ...patch };
    if (patch.name && patch.name !== existing.name) {
      nextPatch.slug = await generateUniqueSlug(patch.name, id);
    }
    const updated = await db.updateProduct(id, nextPatch, adminUserId);
    return {
      ...updated,
      category_label: CATEGORY_MAP[updated.category]?.label || updated.category,
    };
  },

  async remove(id, adminUserId) {
    const existing = await db.getProductById(id);
    if (!existing) {
      throw notFoundError('Product not found.');
    }

    // Extract image public IDs before DB transaction so cleanup never loses references
    const imagesToCleanup = existing.images || [];
    const deletionSummary = await db.deleteProductTransaction(id, adminUserId);
    if (!deletionSummary) {
      throw notFoundError('Product not found.');
    }

    const cleanupResults = [];
    for (const img of imagesToCleanup) {
      const res = await deleteRemoteOrLocalAsset(img.cloudinary_public_id);
      cleanupResults.push({ id: img.id, ok: res.ok });
    }

    return {
      deleted: true,
      product_id: id,
      deleted_appointments_count: deletionSummary.deletedAppointmentsCount,
      images_cleanup: cleanupResults,
    };
  },
};
