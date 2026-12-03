import { Router } from 'express';
import {
  appointmentCreateLimiter,
  appointmentStatusLimiter,
} from '../../middleware/rateLimiters.js';
import {
  createAppointmentSchema,
  statusLookupSchema,
} from '../../validators/appointmentValidators.js';
import { appointmentService } from './appointmentService.js';

export const publicAppointmentRouter = Router();

publicAppointmentRouter.post('/', appointmentCreateLimiter, async (req, res, next) => {
  try {
    const body = createAppointmentSchema.parse(req.body);
    const result = await appointmentService.createGuestRequest(body);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

publicAppointmentRouter.post('/status', appointmentStatusLimiter, async (req, res, next) => {
  try {
    const body = statusLookupSchema.parse(req.body);
    const result = await appointmentService.lookupGuestStatus(body.tracking_credential);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});
