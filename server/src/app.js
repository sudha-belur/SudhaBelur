import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, validateProductionEnv } from './config/env.js';
import { checkPostgresHealth } from './database/pgClient.js';
import { requestContext } from './middleware/requestContext.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { publicProductRouter } from './modules/products/productRoutes.js';
import { adminProductRouter } from './modules/products/adminProductRoutes.js';
import { publicAppointmentRouter } from './modules/appointments/appointmentRoutes.js';
import { adminAppointmentRouter } from './modules/appointments/adminAppointmentRoutes.js';
import { adminAuthRouter } from './modules/auth/authRoutes.js';
import { adminUploadRouter } from './modules/uploads/uploadRoutes.js';
import { LOCAL_UPLOADS_DIR } from './modules/uploads/cloudinaryService.js';
import { adminSettingsRouter, publicSettingsRouter } from './modules/settings/settingsRoutes.js';

export function createApp() {
  validateProductionEnv();
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const allowed = [...env.clientOrigins];
        if (!env.isProduction) {
          allowed.push('http://127.0.0.1:5173', 'http://localhost:5173');
        }
        if (allowed.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '64kb' }));
  app.use(requestContext);

  // Serve locally uploaded images in non-Cloudinary local dev mode
  app.use('/uploads', express.static(LOCAL_UPLOADS_DIR));

  const healthHandler = async (req, res) => {
    try {
      const dbStatus = await checkPostgresHealth();
      res.status(200).json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        storage_mode: dbStatus.mode,
      });
    } catch {
      res.status(503).json({
        status: 'degraded',
        timestamp: new Date().toISOString(),
      });
    }
  };

  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  // Public API v1
  app.use('/api/v1', publicProductRouter);
  app.use('/api/v1/appointments', publicAppointmentRouter);
  app.use('/api/v1', publicSettingsRouter);

  // Admin API v1
  app.use('/api/v1/admin/auth', adminAuthRouter);
  app.use('/api/v1/admin/products', adminProductRouter);
  app.use('/api/v1/admin', adminUploadRouter);
  app.use('/api/v1/admin', adminAppointmentRouter);
  app.use('/api/v1/admin', adminSettingsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
