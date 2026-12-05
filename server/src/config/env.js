import crypto from 'node:crypto';
import dotenv from 'dotenv';

if (process.env.NODE_ENV !== 'test') {
  dotenv.config();
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';

// Ephemeral fallback secret is strictly for local dev/test when .env is not yet populated.
const devEphemeralSecret = crypto
  .createHash('sha256')
  .update(`sudhabelur-dev-${process.cwd()}`)
  .digest('hex');

export function validateProductionEnv() {
  if (!isProduction) return;
  const required = [
    'DATABASE_URL',
    'SUPABASE_URL',
    'SUPABASE_PUBLISHABLE_KEY',
    'TRACKING_TOKEN_PEPPER',
  ];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }
}

const clean = (val) =>
  String(val || '')
    .trim()
    .replace(/^['"]|['"]$/g, '');

export const env = {
  nodeEnv,
  isProduction,
  port: Number(process.env.PORT || 5000),
  host: process.env.HOST || '0.0.0.0',
  clientOrigins: clean(process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  databaseUrl: clean(process.env.DATABASE_URL),
  supabaseUrl: clean(process.env.SUPABASE_URL),
  supabasePublishableKey: clean(process.env.SUPABASE_PUBLISHABLE_KEY),
  cloudinary: {
    cloudName: clean(process.env.CLOUDINARY_CLOUD_NAME),
    apiKey: clean(process.env.CLOUDINARY_API_KEY),
    apiSecret: clean(process.env.CLOUDINARY_API_SECRET),
  },
  trackingTokenPepper: clean(process.env.TRACKING_TOKEN_PEPPER) || devEphemeralSecret,
};

export const hasPostgres = Boolean(env.databaseUrl);
export const hasSupabaseAuth = Boolean(env.supabaseUrl && env.supabasePublishableKey);
export const hasCloudinary = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);
