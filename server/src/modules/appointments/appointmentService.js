import { STATUS_NEXT_STEP_COPY } from '../../config/constants.js';
import { env } from '../../config/env.js';
import { db } from '../../database/index.js';
import {
  generateReferenceCode,
  generateTrackingCredential,
  hashTrackingCredential,
} from '../../utils/crypto.js';
import { notFoundError, validationError } from '../../utils/errors.js';

export const appointmentService = {
  async createGuestRequest(payload) {
    let relatedProduct = null;
    if (payload.product_id) {
      const product = await db.getProductById(payload.product_id);
      if (!product || !product.is_published) {
        throw validationError('The selected garment could not be found.', {
          product_id: 'Selected garment is unavailable.',
        });
      }
      if (product.availability !== 'available') {
        throw validationError(
          'This garment is currently unavailable and cannot be booked through a product appointment request.',
          { product_id: 'Unavailable garments cannot be booked.' }
        );
      }
      relatedProduct = product;
    }

    const trackingCredential = generateTrackingCredential();
    const trackingTokenHash = hashTrackingCredential(trackingCredential, env.trackingTokenPepper);
    const referenceCode = generateReferenceCode();

    const created = await db.createAppointment({
      reference_code: referenceCode,
      product_id: relatedProduct ? relatedProduct.id : null,
      customer_name: payload.customer_name,
      phone: payload.phone,
      address: payload.address,
      pincode: payload.pincode,
      service_type: payload.service_type,
      additional_message: payload.additional_message ?? null,
      tracking_token_hash: trackingTokenHash,
    });

    return {
      reference_code: created.reference_code,
      tracking_credential: trackingCredential,
      status: created.status,
      service_type: created.service_type,
      related_product: relatedProduct
        ? { id: relatedProduct.id, name: relatedProduct.name, slug: relatedProduct.slug }
        : null,
      created_at: created.created_at,
    };
  },

  async lookupGuestStatus(trackingCredential) {
    const tokenHash = hashTrackingCredential(trackingCredential, env.trackingTokenPepper);
    const match = await db.findAppointmentStatusByTokenHash(tokenHash);
    if (!match) {
      throw notFoundError(
        'No matching appointment request was found. Please verify your private tracking credential or contact SudhaBelur directly.'
      );
    }

    return {
      reference_code: match.reference_code,
      status: match.status,
      created_at: match.created_at,
      updated_at: match.updated_at,
      next_step: STATUS_NEXT_STEP_COPY[match.status] || STATUS_NEXT_STEP_COPY.pending,
    };
  },

  async listAdmin({ status, page, limit }) {
    return db.listAdminAppointments({ status, page, limit });
  },

  async getAdminById(id) {
    const appt = await db.getAdminAppointmentById(id);
    if (!appt) {
      throw notFoundError('Appointment request not found.');
    }
    return appt;
  },

  async updateStatus(id, { status, note }, adminUserId) {
    const result = await db.updateAppointmentStatus(id, {
      newStatus: status,
      adminUserId,
      note: note ?? null,
    });
    if (!result) {
      throw notFoundError('Appointment request not found.');
    }
    if (result.noChange) {
      return db.getAdminAppointmentById(id);
    }
    return db.getAdminAppointmentById(id);
  },

  async getDashboardSummary() {
    return db.getDashboardCounts();
  },
};
