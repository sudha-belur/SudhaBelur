import { Router } from 'express';
import { APPOINTMENT_STATUSES } from '../../config/constants.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validationError } from '../../utils/errors.js';
import { updateAppointmentStatusSchema } from '../../validators/appointmentValidators.js';
import { appointmentService } from './appointmentService.js';

export const adminAppointmentRouter = Router();

adminAppointmentRouter.use(requireAdmin);

adminAppointmentRouter.get('/dashboard', async (req, res, next) => {
  try {
    const summary = await appointmentService.getDashboardSummary();
    res.status(200).json({ summary });
  } catch (err) {
    next(err);
  }
});

adminAppointmentRouter.get('/appointments', async (req, res, next) => {
  try {
    const status = req.query.status ? String(req.query.status).trim() : undefined;
    if (status && !APPOINTMENT_STATUSES.includes(status)) {
      throw validationError('Invalid appointment status filter.', { status: 'Invalid status.' });
    }
    const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '20'), 10) || 20));
    const result = await appointmentService.listAdmin({ status, page, limit });
    res.status(200).json({
      items: result.items,
      pagination: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        total_pages: Math.max(1, Math.ceil(result.total / result.limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminAppointmentRouter.get('/appointments/:id', async (req, res, next) => {
  try {
    const appointment = await appointmentService.getAdminById(req.params.id);
    res.status(200).json({ appointment });
  } catch (err) {
    next(err);
  }
});

adminAppointmentRouter.patch('/appointments/:id/status', async (req, res, next) => {
  try {
    const body = updateAppointmentStatusSchema.parse(req.body);
    const appointment = await appointmentService.updateStatus(req.params.id, body, req.admin.id);
    res.status(200).json({ appointment });
  } catch (err) {
    next(err);
  }
});
