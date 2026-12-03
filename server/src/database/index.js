import crypto from 'node:crypto';
import { hasPostgres, env } from '../config/env.js';
import { query, withTransaction } from './pgClient.js';
import { readLocalDb, withLocalTransaction } from './localStore.js';

function sortImages(images) {
  return [...images].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return new Date(a.created_at) - new Date(b.created_at);
  });
}

function attachImagesLocal(products, allImages) {
  const byProduct = new Map();
  for (const img of allImages) {
    if (!byProduct.has(img.product_id)) byProduct.set(img.product_id, []);
    byProduct.get(img.product_id).push(img);
  }
  return products.map((p) => ({
    ...p,
    price: p.price === null || p.price === undefined ? null : Number(p.price),
    images: sortImages(byProduct.get(p.id) || []),
  }));
}

async function attachImagesPg(clientOrQuery, products) {
  if (products.length === 0) return [];
  const ids = products.map((p) => p.id);
  const { rows: images } = await clientOrQuery(
    `select id, product_id, cloudinary_public_id, image_url, alt_text, sort_order, created_at
     from product_images
     where product_id = any($1::uuid[])
     order by sort_order asc, created_at asc`,
    [ids]
  );
  return attachImagesLocal(products, images);
}

export const db = {
  // ---------------- Admin Users ----------------
  async getAdminByAuthUserId(authUserId) {
    if (hasPostgres) {
      const { rows } = await query(
        'select id, auth_user_id, username, phone, role, is_active, created_at from admin_users where auth_user_id = $1 limit 1',
        [authUserId]
      );
      return rows[0] || null;
    }
    const store = await readLocalDb();
    return store.admin_users.find((a) => a.auth_user_id === authUserId) || null;
  },

  async getAdminByUsername(username) {
    const normalized = String(username || '').trim().toLowerCase();
    if (hasPostgres) {
      const { rows } = await query(
        'select id, auth_user_id, username, phone, role, is_active, created_at from admin_users where lower(username) = $1 limit 1',
        [normalized]
      );
      if (rows[0]) return rows[0];
      // Bootstrap pre-configured admin record if admin_users is empty and username matches configured admin
      if (normalized === env.admin.username.toLowerCase()) {
        const countRes = await query('select count(*)::int as cnt from admin_users');
        if (countRes.rows[0].cnt === 0) {
          const authUuid = crypto.randomUUID();
          const inserted = await query(
            `insert into admin_users (auth_user_id, username, phone, role, is_active)
             values ($1, $2, $3, 'admin', true)
             returning id, auth_user_id, username, phone, role, is_active, created_at`,
            [authUuid, env.admin.username, env.admin.phone]
          );
          return inserted.rows[0];
        }
      }
      return null;
    }
    const store = await readLocalDb();
    return store.admin_users.find((a) => (a.username || '').toLowerCase() === normalized) || null;
  },

  async getAdminById(id) {
    if (hasPostgres) {
      const { rows } = await query(
        'select id, auth_user_id, username, phone, role, is_active, created_at from admin_users where id = $1 limit 1',
        [id]
      );
      return rows[0] || null;
    }
    const store = await readLocalDb();
    return store.admin_users.find((a) => a.id === id) || null;
  },

  // ---------------- Public Products ----------------
  async listPublicProducts({ category, availability, search, page = 1, limit = 12 }) {
    const offset = (page - 1) * limit;
    if (hasPostgres) {
      const conditions = ['is_published = true'];
      const params = [];
      if (category) {
        params.push(category);
        conditions.push(`category = $${params.length}`);
      }
      if (availability) {
        params.push(availability);
        conditions.push(`availability = $${params.length}`);
      }
      if (search) {
        params.push(`%${search}%`);
        conditions.push(`(name ilike $${params.length} or coalesce(description, '') ilike $${params.length})`);
      }
      const whereSql = `where ${conditions.join(' and ')}`;
      const countRes = await query(`select count(*)::int as total from products ${whereSql}`, params);
      const total = countRes.rows[0].total;

      params.push(limit, offset);
      const { rows } = await query(
        `select id, name, slug, category, description, price, availability, sort_order, created_at, updated_at
         from products
         ${whereSql}
         order by sort_order asc, created_at desc
         limit $${params.length - 1} offset $${params.length}`,
        params
      );
      const items = await attachImagesPg(query, rows);
      return { items, total, page, limit };
    }

    const store = await readLocalDb();
    let list = store.products.filter((p) => p.is_published === true);
    if (category) list = list.filter((p) => p.category === category);
    if (availability) list = list.filter((p) => p.availability === availability);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
      );
    }
    list.sort((a, b) => {
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return new Date(b.created_at) - new Date(a.created_at);
    });
    const total = list.length;
    const paged = list.slice(offset, offset + limit);
    return {
      items: attachImagesLocal(paged, store.product_images),
      total,
      page,
      limit,
    };
  },

  async getPublicProductBySlug(slug) {
    if (hasPostgres) {
      const { rows } = await query(
        `select id, name, slug, category, description, price, availability, sort_order, created_at, updated_at
         from products
         where slug = $1 and is_published = true
         limit 1`,
        [slug]
      );
      if (!rows[0]) return null;
      const [item] = await attachImagesPg(query, rows);
      return item;
    }
    const store = await readLocalDb();
    const product = store.products.find((p) => p.slug === slug && p.is_published === true);
    if (!product) return null;
    return attachImagesLocal([product], store.product_images)[0];
  },

  async getProductById(id) {
    if (hasPostgres) {
      const { rows } = await query(
        `select id, name, slug, category, description, price, availability, is_published, sort_order, created_at, updated_at
         from products where id = $1 limit 1`,
        [id]
      );
      if (!rows[0]) return null;
      const [item] = await attachImagesPg(query, rows);
      return item;
    }
    const store = await readLocalDb();
    const product = store.products.find((p) => p.id === id);
    if (!product) return null;
    return attachImagesLocal([product], store.product_images)[0];
  },

  // ---------------- Admin Products ----------------
  async listAdminProducts({ category, availability, published, page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    if (hasPostgres) {
      const conditions = [];
      const params = [];
      if (category) {
        params.push(category);
        conditions.push(`category = $${params.length}`);
      }
      if (availability) {
        params.push(availability);
        conditions.push(`availability = $${params.length}`);
      }
      if (typeof published === 'boolean') {
        params.push(published);
        conditions.push(`is_published = $${params.length}`);
      }
      const whereSql = conditions.length ? `where ${conditions.join(' and ')}` : '';
      const countRes = await query(`select count(*)::int as total from products ${whereSql}`, params);
      const total = countRes.rows[0].total;
      params.push(limit, offset);
      const { rows } = await query(
        `select id, name, slug, category, description, price, availability, is_published, sort_order, created_at, updated_at
         from products
         ${whereSql}
         order by sort_order asc, created_at desc
         limit $${params.length - 1} offset $${params.length}`,
        params
      );
      const items = await attachImagesPg(query, rows);
      return { items, total, page, limit };
    }

    const store = await readLocalDb();
    let list = [...store.products];
    if (category) list = list.filter((p) => p.category === category);
    if (availability) list = list.filter((p) => p.availability === availability);
    if (typeof published === 'boolean') list = list.filter((p) => p.is_published === published);
    list.sort((a, b) => {
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return new Date(b.created_at) - new Date(a.created_at);
    });
    const total = list.length;
    const paged = list.slice(offset, offset + limit);
    return {
      items: attachImagesLocal(paged, store.product_images),
      total,
      page,
      limit,
    };
  },

  async slugExists(slug, excludeId = null) {
    if (hasPostgres) {
      const params = [slug];
      let sql = 'select 1 from products where slug = $1';
      if (excludeId) {
        params.push(excludeId);
        sql += ' and id <> $2';
      }
      const { rows } = await query(sql, params);
      return rows.length > 0;
    }
    const store = await readLocalDb();
    return store.products.some((p) => p.slug === slug && p.id !== excludeId);
  },

  async createProduct(data, adminUserId) {
    if (hasPostgres) {
      return withTransaction(async (client) => {
        const { rows } = await client.query(
          `insert into products (name, slug, category, description, price, availability, is_published, sort_order)
           values ($1, $2, $3, $4, $5, $6, $7, $8)
           returning id, name, slug, category, description, price, availability, is_published, sort_order, created_at, updated_at`,
          [
            data.name,
            data.slug,
            data.category,
            data.description ?? null,
            data.price ?? null,
            data.availability,
            data.is_published,
            data.sort_order ?? 0,
          ]
        );
        const created = rows[0];
        await client.query(
          `insert into audit_logs (admin_user_id, action, entity_type, entity_id, details)
           values ($1, 'PRODUCT_CREATED', 'product', $2, $3::jsonb)`,
          [adminUserId, created.id, JSON.stringify({ name: created.name, category: created.category })]
        );
        return { ...created, price: created.price === null ? null : Number(created.price), images: [] };
      });
    }

    return withLocalTransaction(async (store) => {
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        name: data.name,
        slug: data.slug,
        category: data.category,
        description: data.description ?? null,
        price: data.price === undefined ? null : data.price,
        availability: data.availability,
        is_published: Boolean(data.is_published),
        sort_order: Number(data.sort_order ?? 0),
        created_at: now,
        updated_at: now,
      };
      store.products.push(created);
      store.audit_logs.push({
        id: crypto.randomUUID(),
        admin_user_id: adminUserId,
        action: 'PRODUCT_CREATED',
        entity_type: 'product',
        entity_id: created.id,
        details: { name: created.name, category: created.category },
        created_at: now,
      });
      return { ...created, images: [] };
    });
  },

  async updateProduct(id, patch, adminUserId) {
    if (hasPostgres) {
      return withTransaction(async (client) => {
        const fields = [];
        const params = [];
        const allowed = ['name', 'slug', 'category', 'description', 'price', 'availability', 'is_published', 'sort_order'];
        for (const key of allowed) {
          if (Object.hasOwn(patch, key)) {
            params.push(patch[key]);
            fields.push(`${key} = $${params.length}`);
          }
        }
        if (fields.length === 0) {
          const existing = await client.query(
            `select id, name, slug, category, description, price, availability, is_published, sort_order, created_at, updated_at
             from products where id = $1`,
            [id]
          );
          if (!existing.rows[0]) return null;
          const [withImgs] = await attachImagesPg(client.query.bind(client), existing.rows);
          return withImgs;
        }
        fields.push('updated_at = now()');
        params.push(id);
        const { rows } = await client.query(
          `update products set ${fields.join(', ')} where id = $${params.length}
           returning id, name, slug, category, description, price, availability, is_published, sort_order, created_at, updated_at`,
          params
        );
        if (!rows[0]) return null;
        await client.query(
          `insert into audit_logs (admin_user_id, action, entity_type, entity_id, details)
           values ($1, 'PRODUCT_UPDATED', 'product', $2, $3::jsonb)`,
          [adminUserId, id, JSON.stringify({ updated_fields: Object.keys(patch) })]
        );
        const [withImgs] = await attachImagesPg(client.query.bind(client), rows);
        return withImgs;
      });
    }

    return withLocalTransaction(async (store) => {
      const idx = store.products.findIndex((p) => p.id === id);
      if (idx === -1) return null;
      const now = new Date().toISOString();
      const updated = {
        ...store.products[idx],
        ...patch,
        updated_at: now,
      };
      store.products[idx] = updated;
      store.audit_logs.push({
        id: crypto.randomUUID(),
        admin_user_id: adminUserId,
        action: 'PRODUCT_UPDATED',
        entity_type: 'product',
        entity_id: id,
        details: { updated_fields: Object.keys(patch) },
        created_at: now,
      });
      return attachImagesLocal([updated], store.product_images)[0];
    });
  },

  async deleteProductTransaction(id, adminUserId) {
    if (hasPostgres) {
      return withTransaction(async (client) => {
        const existingRes = await client.query('select id, name from products where id = $1', [id]);
        if (!existingRes.rows[0]) return null;
        const productName = existingRes.rows[0].name;

        const imgRes = await client.query(
          'select id, cloudinary_public_id from product_images where product_id = $1',
          [id]
        );
        const imagesToDelete = imgRes.rows;

        // Business rule (§8.4 / §9): delete associated Pending and Rejected appointments; preserve Approved (ON DELETE SET NULL).
        const delApptRes = await client.query(
          `delete from appointments
           where product_id = $1 and status in ('pending', 'rejected')
           returning id`,
          [id]
        );

        await client.query(
          `update appointments set product_id = null, updated_at = now()
           where product_id = $1 and status = 'approved'`,
          [id]
        );

        await client.query('delete from products where id = $1', [id]);

        await client.query(
          `insert into audit_logs (admin_user_id, action, entity_type, entity_id, details)
           values ($1, 'PRODUCT_DELETED', 'product', $2, $3::jsonb)`,
          [
            adminUserId,
            id,
            JSON.stringify({
              name: productName,
              deleted_pending_or_rejected_appointments: delApptRes.rowCount,
              images_count: imagesToDelete.length,
            }),
          ]
        );

        return {
          productId: id,
          productName,
          imagesToDelete,
          deletedAppointmentsCount: delApptRes.rowCount,
        };
      });
    }

    return withLocalTransaction(async (store) => {
      const prodIdx = store.products.findIndex((p) => p.id === id);
      if (prodIdx === -1) return null;
      const product = store.products[prodIdx];
      const now = new Date().toISOString();

      const imagesToDelete = store.product_images.filter((img) => img.product_id === id);
      store.product_images = store.product_images.filter((img) => img.product_id !== id);

      const deletedApptIds = new Set();
      store.appointments = store.appointments.filter((appt) => {
        if (appt.product_id === id && (appt.status === 'pending' || appt.status === 'rejected')) {
          deletedApptIds.add(appt.id);
          return false;
        }
        return true;
      });
      store.appointment_status_history = store.appointment_status_history.filter(
        (h) => !deletedApptIds.has(h.appointment_id)
      );
      for (const appt of store.appointments) {
        if (appt.product_id === id && appt.status === 'approved') {
          appt.product_id = null;
          appt.updated_at = now;
        }
      }

      store.products.splice(prodIdx, 1);

      store.audit_logs.push({
        id: crypto.randomUUID(),
        admin_user_id: adminUserId,
        action: 'PRODUCT_DELETED',
        entity_type: 'product',
        entity_id: id,
        details: {
          name: product.name,
          deleted_pending_or_rejected_appointments: deletedApptIds.size,
          images_count: imagesToDelete.length,
        },
        created_at: now,
      });

      return {
        productId: id,
        productName: product.name,
        imagesToDelete,
        deletedAppointmentsCount: deletedApptIds.size,
      };
    });
  },

  // ---------------- Product Images ----------------
  async addProductImage(productId, data, adminUserId) {
    if (hasPostgres) {
      return withTransaction(async (client) => {
        const orderRes = await client.query(
          'select coalesce(max(sort_order), -1) + 1 as next_order from product_images where product_id = $1',
          [productId]
        );
        const sortOrder = data.sort_order ?? orderRes.rows[0].next_order;
        const { rows } = await client.query(
          `insert into product_images (product_id, cloudinary_public_id, image_url, alt_text, sort_order)
           values ($1, $2, $3, $4, $5)
           returning id, product_id, cloudinary_public_id, image_url, alt_text, sort_order, created_at`,
          [productId, data.cloudinary_public_id, data.image_url, data.alt_text ?? null, sortOrder]
        );
        await client.query(
          `insert into audit_logs (admin_user_id, action, entity_type, entity_id, details)
           values ($1, 'PRODUCT_IMAGE_ADDED', 'product_image', $2, $3::jsonb)`,
          [adminUserId, rows[0].id, JSON.stringify({ product_id: productId })]
        );
        return rows[0];
      });
    }

    return withLocalTransaction(async (store) => {
      const existing = store.product_images.filter((i) => i.product_id === productId);
      const maxOrder = existing.reduce((max, i) => Math.max(max, i.sort_order), -1);
      const created = {
        id: crypto.randomUUID(),
        product_id: productId,
        cloudinary_public_id: data.cloudinary_public_id,
        image_url: data.image_url,
        alt_text: data.alt_text ?? null,
        sort_order: data.sort_order ?? maxOrder + 1,
        created_at: new Date().toISOString(),
      };
      store.product_images.push(created);
      store.audit_logs.push({
        id: crypto.randomUUID(),
        admin_user_id: adminUserId,
        action: 'PRODUCT_IMAGE_ADDED',
        entity_type: 'product_image',
        entity_id: created.id,
        details: { product_id: productId },
        created_at: created.created_at,
      });
      return created;
    });
  },

  async reorderProductImages(productId, orderedImageIds, adminUserId) {
    if (hasPostgres) {
      return withTransaction(async (client) => {
        for (let i = 0; i < orderedImageIds.length; i += 1) {
          await client.query(
            'update product_images set sort_order = $1 where id = $2 and product_id = $3',
            [i, orderedImageIds[i], productId]
          );
        }
        const { rows } = await client.query(
          `select id, product_id, cloudinary_public_id, image_url, alt_text, sort_order, created_at
           from product_images where product_id = $1 order by sort_order asc, created_at asc`,
          [productId]
        );
        await client.query(
          `insert into audit_logs (admin_user_id, action, entity_type, entity_id, details)
           values ($1, 'PRODUCT_IMAGES_REORDERED', 'product', $2, $3::jsonb)`,
          [adminUserId, productId, JSON.stringify({ count: orderedImageIds.length })]
        );
        return rows;
      });
    }

    return withLocalTransaction(async (store) => {
      const orderMap = new Map(orderedImageIds.map((id, idx) => [id, idx]));
      for (const img of store.product_images) {
        if (img.product_id === productId && orderMap.has(img.id)) {
          img.sort_order = orderMap.get(img.id);
        }
      }
      store.audit_logs.push({
        id: crypto.randomUUID(),
        admin_user_id: adminUserId,
        action: 'PRODUCT_IMAGES_REORDERED',
        entity_type: 'product',
        entity_id: productId,
        details: { count: orderedImageIds.length },
        created_at: new Date().toISOString(),
      });
      return sortImages(store.product_images.filter((i) => i.product_id === productId));
    });
  },

  async getProductImage(productId, imageId) {
    if (hasPostgres) {
      const { rows } = await query(
        `select id, product_id, cloudinary_public_id, image_url, alt_text, sort_order, created_at
         from product_images where id = $1 and product_id = $2 limit 1`,
        [imageId, productId]
      );
      return rows[0] || null;
    }
    const store = await readLocalDb();
    return store.product_images.find((i) => i.id === imageId && i.product_id === productId) || null;
  },

  async deleteProductImageRow(productId, imageId, adminUserId) {
    if (hasPostgres) {
      return withTransaction(async (client) => {
        const { rows } = await client.query(
          `delete from product_images where id = $1 and product_id = $2
           returning id, product_id, cloudinary_public_id, image_url`,
          [imageId, productId]
        );
        if (!rows[0]) return null;
        await client.query(
          `insert into audit_logs (admin_user_id, action, entity_type, entity_id, details)
           values ($1, 'PRODUCT_IMAGE_DELETED', 'product_image', $2, $3::jsonb)`,
          [adminUserId, imageId, JSON.stringify({ product_id: productId })]
        );
        return rows[0];
      });
    }

    return withLocalTransaction(async (store) => {
      const idx = store.product_images.findIndex(
        (i) => i.id === imageId && i.product_id === productId
      );
      if (idx === -1) return null;
      const [removed] = store.product_images.splice(idx, 1);
      store.audit_logs.push({
        id: crypto.randomUUID(),
        admin_user_id: adminUserId,
        action: 'PRODUCT_IMAGE_DELETED',
        entity_type: 'product_image',
        entity_id: imageId,
        details: { product_id: productId },
        created_at: new Date().toISOString(),
      });
      return removed;
    });
  },

  async enqueueCloudinaryCleanup(publicId, errorMessage) {
    if (hasPostgres) {
      await query(
        `insert into cloudinary_cleanup_queue (cloudinary_public_id, error_message)
         values ($1, $2)`,
        [publicId, errorMessage]
      );
      return;
    }
    await withLocalTransaction(async (store) => {
      store.cloudinary_cleanup_queue.push({
        id: crypto.randomUUID(),
        cloudinary_public_id: publicId,
        error_message: errorMessage,
        attempts: 1,
        resolved_at: null,
        created_at: new Date().toISOString(),
      });
    });
  },

  // ---------------- Appointments ----------------
  async createAppointment(data) {
    if (hasPostgres) {
      return withTransaction(async (client) => {
        const { rows } = await client.query(
          `insert into appointments (
             reference_code, product_id, customer_name, phone, address, pincode,
             service_type, additional_message, status, tracking_token_hash
           ) values ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', $9)
           returning id, reference_code, product_id, service_type, status, created_at, updated_at`,
          [
            data.reference_code,
            data.product_id ?? null,
            data.customer_name,
            data.phone,
            data.address,
            data.pincode,
            data.service_type,
            data.additional_message ?? null,
            data.tracking_token_hash,
          ]
        );
        const created = rows[0];
        await client.query(
          `insert into appointment_status_history (appointment_id, old_status, new_status, changed_by, note)
           values ($1, null, 'pending', null, null)`,
          [created.id]
        );
        return created;
      });
    }

    return withLocalTransaction(async (store) => {
      const now = new Date().toISOString();
      const created = {
        id: crypto.randomUUID(),
        reference_code: data.reference_code,
        product_id: data.product_id ?? null,
        customer_name: data.customer_name,
        phone: data.phone,
        address: data.address,
        pincode: data.pincode,
        service_type: data.service_type,
        additional_message: data.additional_message ?? null,
        status: 'pending',
        tracking_token_hash: data.tracking_token_hash,
        created_at: now,
        updated_at: now,
        reviewed_at: null,
        reviewed_by: null,
      };
      store.appointments.push(created);
      store.appointment_status_history.push({
        id: crypto.randomUUID(),
        appointment_id: created.id,
        old_status: null,
        new_status: 'pending',
        changed_by: null,
        note: null,
        created_at: now,
      });
      return {
        id: created.id,
        reference_code: created.reference_code,
        product_id: created.product_id,
        service_type: created.service_type,
        status: created.status,
        created_at: created.created_at,
        updated_at: created.updated_at,
      };
    });
  },

  async findAppointmentStatusByTokenHash(tokenHash) {
    if (hasPostgres) {
      const { rows } = await query(
        `select reference_code, status, created_at, updated_at
         from appointments
         where tracking_token_hash = $1
         limit 1`,
        [tokenHash]
      );
      return rows[0] || null;
    }
    const store = await readLocalDb();
    const match = store.appointments.find((a) => a.tracking_token_hash === tokenHash);
    if (!match) return null;
    return {
      reference_code: match.reference_code,
      status: match.status,
      created_at: match.created_at,
      updated_at: match.updated_at,
    };
  },

  async listAdminAppointments({ status, page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    if (hasPostgres) {
      const conditions = [];
      const params = [];
      if (status) {
        params.push(status);
        conditions.push(`a.status = $${params.length}`);
      }
      const whereSql = conditions.length ? `where ${conditions.join(' and ')}` : '';
      const countRes = await query(`select count(*)::int as total from appointments a ${whereSql}`, params);
      const total = countRes.rows[0].total;
      params.push(limit, offset);
      const { rows } = await query(
        `select a.id, a.reference_code, a.product_id, p.name as product_name, p.slug as product_slug,
                a.customer_name, a.phone, a.address, a.pincode, a.service_type,
                a.additional_message, a.status, a.created_at, a.updated_at, a.reviewed_at, a.reviewed_by
         from appointments a
         left join products p on p.id = a.product_id
         ${whereSql}
         order by a.created_at desc
         limit $${params.length - 1} offset $${params.length}`,
        params
      );
      return { items: rows, total, page, limit };
    }

    const store = await readLocalDb();
    const productById = new Map(store.products.map((p) => [p.id, p]));
    let list = [...store.appointments];
    if (status) list = list.filter((a) => a.status === status);
    list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    const total = list.length;
    const paged = list.slice(offset, offset + limit).map((a) => {
      const prod = a.product_id ? productById.get(a.product_id) : null;
      return {
        id: a.id,
        reference_code: a.reference_code,
        product_id: a.product_id,
        product_name: prod ? prod.name : null,
        product_slug: prod ? prod.slug : null,
        customer_name: a.customer_name,
        phone: a.phone,
        address: a.address,
        pincode: a.pincode,
        service_type: a.service_type,
        additional_message: a.additional_message,
        status: a.status,
        created_at: a.created_at,
        updated_at: a.updated_at,
        reviewed_at: a.reviewed_at,
        reviewed_by: a.reviewed_by,
      };
    });
    return { items: paged, total, page, limit };
  },

  async getAdminAppointmentById(id) {
    if (hasPostgres) {
      const { rows } = await query(
        `select a.id, a.reference_code, a.product_id, p.name as product_name, p.slug as product_slug, p.category as product_category,
                a.customer_name, a.phone, a.address, a.pincode, a.service_type,
                a.additional_message, a.status, a.created_at, a.updated_at, a.reviewed_at, a.reviewed_by
         from appointments a
         left join products p on p.id = a.product_id
         where a.id = $1
         limit 1`,
        [id]
      );
      if (!rows[0]) return null;
      const histRes = await query(
        `select h.id, h.old_status, h.new_status, h.changed_by, u.username as changed_by_username, h.note, h.created_at
         from appointment_status_history h
         left join admin_users u on u.id = h.changed_by
         where h.appointment_id = $1
         order by h.created_at asc`,
        [id]
      );
      return { ...rows[0], history: histRes.rows };
    }

    const store = await readLocalDb();
    const a = store.appointments.find((item) => item.id === id);
    if (!a) return null;
    const prod = a.product_id ? store.products.find((p) => p.id === a.product_id) : null;
    const adminMap = new Map(store.admin_users.map((u) => [u.id, u.username]));
    const history = store.appointment_status_history
      .filter((h) => h.appointment_id === id)
      .sort((x, y) => new Date(x.created_at) - new Date(y.created_at))
      .map((h) => ({
        id: h.id,
        old_status: h.old_status,
        new_status: h.new_status,
        changed_by: h.changed_by,
        changed_by_username: h.changed_by ? adminMap.get(h.changed_by) || 'admin' : null,
        note: h.note,
        created_at: h.created_at,
      }));

    return {
      id: a.id,
      reference_code: a.reference_code,
      product_id: a.product_id,
      product_name: prod ? prod.name : null,
      product_slug: prod ? prod.slug : null,
      product_category: prod ? prod.category : null,
      customer_name: a.customer_name,
      phone: a.phone,
      address: a.address,
      pincode: a.pincode,
      service_type: a.service_type,
      additional_message: a.additional_message,
      status: a.status,
      created_at: a.created_at,
      updated_at: a.updated_at,
      reviewed_at: a.reviewed_at,
      reviewed_by: a.reviewed_by,
      history,
    };
  },

  async updateAppointmentStatus(id, { newStatus, adminUserId, note = null }) {
    if (hasPostgres) {
      return withTransaction(async (client) => {
        const existingRes = await client.query(
          'select id, status, reference_code from appointments where id = $1 for update',
          [id]
        );
        if (!existingRes.rows[0]) return null;
        const oldStatus = existingRes.rows[0].status;
        if (oldStatus === newStatus) {
          return { noChange: true, oldStatus };
        }
        const { rows } = await client.query(
          `update appointments
           set status = $1, reviewed_at = now(), reviewed_by = $2, updated_at = now()
           where id = $3
           returning id, reference_code, status, reviewed_at, reviewed_by, updated_at`,
          [newStatus, adminUserId, id]
        );
        await client.query(
          `insert into appointment_status_history (appointment_id, old_status, new_status, changed_by, note)
           values ($1, $2, $3, $4, $5)`,
          [id, oldStatus, newStatus, adminUserId, note]
        );
        await client.query(
          `insert into audit_logs (admin_user_id, action, entity_type, entity_id, details)
           values ($1, 'APPOINTMENT_STATUS_UPDATED', 'appointment', $2, $3::jsonb)`,
          [
            adminUserId,
            id,
            JSON.stringify({
              reference_code: existingRes.rows[0].reference_code,
              old_status: oldStatus,
              new_status: newStatus,
            }),
          ]
        );
        return rows[0];
      });
    }

    return withLocalTransaction(async (store) => {
      const idx = store.appointments.findIndex((a) => a.id === id);
      if (idx === -1) return null;
      const appt = store.appointments[idx];
      const oldStatus = appt.status;
      if (oldStatus === newStatus) {
        return { noChange: true, oldStatus };
      }
      const now = new Date().toISOString();
      appt.status = newStatus;
      appt.reviewed_at = now;
      appt.reviewed_by = adminUserId;
      appt.updated_at = now;

      store.appointment_status_history.push({
        id: crypto.randomUUID(),
        appointment_id: id,
        old_status: oldStatus,
        new_status: newStatus,
        changed_by: adminUserId,
        note: note || null,
        created_at: now,
      });

      store.audit_logs.push({
        id: crypto.randomUUID(),
        admin_user_id: adminUserId,
        action: 'APPOINTMENT_STATUS_UPDATED',
        entity_type: 'appointment',
        entity_id: id,
        details: {
          reference_code: appt.reference_code,
          old_status: oldStatus,
          new_status: newStatus,
        },
        created_at: now,
      });

      return {
        id: appt.id,
        reference_code: appt.reference_code,
        status: appt.status,
        reviewed_at: appt.reviewed_at,
        reviewed_by: appt.reviewed_by,
        updated_at: appt.updated_at,
      };
    });
  },

  // ---------------- Dashboard & Settings & Audit ----------------
  async getDashboardCounts() {
    if (hasPostgres) {
      const [apptRes, prodRes] = await Promise.all([
        query(`
          select
            count(*) filter (where status = 'pending')::int as pending,
            count(*) filter (where status = 'approved')::int as approved,
            count(*) filter (where status = 'rejected')::int as rejected,
            count(*)::int as total_appointments
          from appointments
        `),
        query(`
          select
            count(*)::int as total_products,
            count(*) filter (where is_published = true)::int as published_products,
            count(*) filter (where availability = 'unavailable')::int as unavailable_products
          from products
        `),
      ]);
      return {
        pending: apptRes.rows[0].pending,
        approved: apptRes.rows[0].approved,
        rejected: apptRes.rows[0].rejected,
        totalAppointments: apptRes.rows[0].total_appointments,
        totalProducts: prodRes.rows[0].total_products,
        publishedProducts: prodRes.rows[0].published_products,
        unavailableProducts: prodRes.rows[0].unavailable_products,
      };
    }

    const store = await readLocalDb();
    return {
      pending: store.appointments.filter((a) => a.status === 'pending').length,
      approved: store.appointments.filter((a) => a.status === 'approved').length,
      rejected: store.appointments.filter((a) => a.status === 'rejected').length,
      totalAppointments: store.appointments.length,
      totalProducts: store.products.length,
      publishedProducts: store.products.filter((p) => p.is_published).length,
      unavailableProducts: store.products.filter((p) => p.availability === 'unavailable').length,
    };
  },

  async getSiteSettings() {
    if (hasPostgres) {
      const { rows } = await query(
        'select id, business_name, contact_phone, contact_email, address, map_url, opening_hours_text, updated_at from site_settings limit 1'
      );
      return (
        rows[0] || {
          business_name: 'SudhaBelur',
          contact_phone: 'Owner contact number — configure in Admin Settings',
          contact_email: 'Owner email — configure in Admin Settings',
          address: 'Belur, Hassan District, Karnataka, India (Full street address pending owner confirmation)',
          map_url: '',
          opening_hours_text: 'Visit & tailoring hours confirmed manually upon appointment approval.',
        }
      );
    }
    const store = await readLocalDb();
    return store.site_settings;
  },

  async updateSiteSettings(patch, adminUserId) {
    if (hasPostgres) {
      return withTransaction(async (client) => {
        const existing = await client.query('select id from site_settings limit 1');
        let row;
        if (!existing.rows[0]) {
          const res = await client.query(
            `insert into site_settings (business_name, contact_phone, contact_email, address, map_url, opening_hours_text)
             values ($1, $2, $3, $4, $5, $6)
             returning id, business_name, contact_phone, contact_email, address, map_url, opening_hours_text, updated_at`,
            [
              patch.business_name || 'SudhaBelur',
              patch.contact_phone ?? null,
              patch.contact_email ?? null,
              patch.address ?? null,
              patch.map_url ?? null,
              patch.opening_hours_text ?? null,
            ]
          );
          row = res.rows[0];
        } else {
          const res = await client.query(
            `update site_settings
             set business_name = coalesce($1, business_name),
                 contact_phone = $2,
                 contact_email = $3,
                 address = $4,
                 map_url = $5,
                 opening_hours_text = $6,
                 updated_at = now()
             where id = $7
             returning id, business_name, contact_phone, contact_email, address, map_url, opening_hours_text, updated_at`,
            [
              patch.business_name,
              patch.contact_phone ?? null,
              patch.contact_email ?? null,
              patch.address ?? null,
              patch.map_url ?? null,
              patch.opening_hours_text ?? null,
              existing.rows[0].id,
            ]
          );
          row = res.rows[0];
        }
        await client.query(
          `insert into audit_logs (admin_user_id, action, entity_type, entity_id, details)
           values ($1, 'SITE_SETTINGS_UPDATED', 'site_settings', $2, $3::jsonb)`,
          [adminUserId, row.id, JSON.stringify({ updated: Object.keys(patch) })]
        );
        return row;
      });
    }

    return withLocalTransaction(async (store) => {
      const now = new Date().toISOString();
      store.site_settings = {
        ...store.site_settings,
        ...patch,
        updated_at: now,
      };
      store.audit_logs.push({
        id: crypto.randomUUID(),
        admin_user_id: adminUserId,
        action: 'SITE_SETTINGS_UPDATED',
        entity_type: 'site_settings',
        entity_id: store.site_settings.id,
        details: { updated: Object.keys(patch) },
        created_at: now,
      });
      return store.site_settings;
    });
  },

  async recordAuditLog({ adminUserId, action, entityType, entityId = null, details = null }) {
    if (hasPostgres) {
      await query(
        `insert into audit_logs (admin_user_id, action, entity_type, entity_id, details)
         values ($1, $2, $3, $4, $5::jsonb)`,
        [adminUserId, action, entityType, entityId, details ? JSON.stringify(details) : null]
      );
      return;
    }
    await withLocalTransaction(async (store) => {
      store.audit_logs.push({
        id: crypto.randomUUID(),
        admin_user_id: adminUserId,
        action,
        entity_type: entityType,
        entity_id: entityId,
        details,
        created_at: new Date().toISOString(),
      });
    });
  },
};
