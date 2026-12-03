import { Router } from 'express';
import { adminAuthLimiter } from '../../middleware/rateLimiters.js';
import { requireAdmin } from '../../middleware/auth.js';
import {
  adminLoginStep1Schema,
  adminResendOtpSchema,
  adminVerifyOtpSchema,
} from '../../validators/authValidators.js';
import { authService } from './authService.js';
import { db } from '../../database/index.js';

export const adminAuthRouter = Router();

adminAuthRouter.post('/login', adminAuthLimiter, async (req, res, next) => {
  try {
    const body = adminLoginStep1Schema.parse(req.body);
    const result = await authService.initiateLogin(body);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

adminAuthRouter.post('/verify-otp', adminAuthLimiter, async (req, res, next) => {
  try {
    const body = adminVerifyOtpSchema.parse(req.body);
    const result = await authService.verifyOtpAndIssueSession({
      challengeId: body.challenge_id,
      otp: body.otp,
    });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

adminAuthRouter.post('/resend-otp', adminAuthLimiter, async (req, res, next) => {
  try {
    const body = adminResendOtpSchema.parse(req.body);
    const result = await authService.resendOtp({ challengeId: body.challenge_id });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

adminAuthRouter.get('/me', requireAdmin, (req, res) => {
  res.status(200).json({
    admin: {
      id: req.admin.id,
      username: req.admin.username,
      role: req.admin.role,
    },
  });
});

adminAuthRouter.post('/logout', requireAdmin, async (req, res, next) => {
  try {
    await db.recordAuditLog({
      adminUserId: req.admin.id,
      action: 'ADMIN_LOGOUT',
      entityType: 'admin_user',
      entityId: req.admin.id,
      details: null,
    });
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
});
