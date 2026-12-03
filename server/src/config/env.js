import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// Ephemeral fallback secrets are strictly for local dev when .env is not yet populated.
const devEphemeralSecret = crypto
  .createHash('sha256')
  .update(`sudhabelur-dev-${process.cwd()}`)
  .digest('hex');

if (isProduction) {
  const required = ['DATABASE_URL', 'TRACKING_TOKEN_PEPPER', 'SESSION_JWT_SECRET'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }
}

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT || 5000),
  host: process.env.HOST || '0.0.0.0',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL || '',
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabasePublishableKey: process.env.SUPABASE_PUBLISHABLE_KEY || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  trackingTokenPepper: process.env.TRACKING_TOKEN_PEPPER || devEphemeralSecret,
  sessionJwtSecret: process.env.SESSION_JWT_SECRET || devEphemeralSecret,
  admin: {
    username: (process.env.ADMIN_USERNAME || 'sudha t s').trim(),
    password: process.env.ADMIN_PASSWORD || '',
    passwordHash:
      process.env.ADMIN_PASSWORD_HASH ||
      'sudhabelur-admin-salt-v1:8f4bf9ffe3cd52b72de9378d78e61080046aa655167e5abcb9ca4e69956271395971572d7a390cae2aab04db59020a43e961e127c12847dbd8c365455adaf46a',
    phone: (process.env.ADMIN_PHONE || '7892546347').trim(),
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID || '',
    authToken: process.env.TWILIO_AUTH_TOKEN || '',
    fromNumber: process.env.TWILIO_FROM_NUMBER || '',
  },
  publicAppHost: process.env.PUBLIC_APP_HOST || 'localhost',
};

export const hasPostgres = Boolean(env.databaseUrl);
export const hasSupabaseAuth = Boolean(env.supabaseUrl && env.supabasePublishableKey);
export const hasCloudinary = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);
export const hasTwilio = Boolean(
  env.twilio.accountSid && env.twilio.authToken && env.twilio.fromNumber
);
