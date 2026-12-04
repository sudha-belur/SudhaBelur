import { Router } from 'express';
import { requireAdmin } from '../../middleware/auth.js';
import { db } from '../../database/index.js';

export const adminAuthRouter = Router();

adminAuthRouter.get('/me', requireAdmin, (req, res) => {
  res.status(200).json({
    admin: {
      id: req.admin.id,
      auth_user_id: req.admin.auth_user_id,
      email: req.admin.email,
      role: req.admin.role,
      aal: req.admin.aal,
    },
  });
});

adminAuthRouter.post('/audit-login', requireAdmin, async (req, res, next) => {
  try {
    await db.recordAuditLog({
      adminUserId: req.admin.id,
      action: 'ADMIN_LOGIN',
      entityType: 'admin_user',
      entityId: req.admin.id,
      details: { mfa_method: 'totp', aal: req.admin.aal },
    });
    res.status(200).json({ ok: true });
  } catch (err) {
    next(err);
  }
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
