import { Router } from 'express';
import { db } from '../../database/index.js';
import { requireAdmin } from '../../middleware/auth.js';
import { updateSettingsSchema } from '../../validators/settingsValidators.js';

export const publicSettingsRouter = Router();
export const adminSettingsRouter = Router();

publicSettingsRouter.get('/site-settings', async (req, res, next) => {
  try {
    const settings = await db.getSiteSettings();
    res.status(200).json({ settings });
  } catch (err) {
    next(err);
  }
});

adminSettingsRouter.use(requireAdmin);
adminSettingsRouter.patch('/site-settings', async (req, res, next) => {
  try {
    const body = updateSettingsSchema.parse(req.body);
    const settings = await db.updateSiteSettings(body, req.admin.id);
    res.status(200).json({ settings });
  } catch (err) {
    next(err);
  }
});
