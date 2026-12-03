import jwt from 'jsonwebtoken';
import { createClient } from '@supabase/supabase-js';
import { env, hasSupabaseAuth } from '../config/env.js';
import { db } from '../database/index.js';
import { forbiddenError, unauthorizedError } from '../utils/errors.js';

let supabaseAdminVerifier = null;
if (hasSupabaseAuth) {
  supabaseAdminVerifier = createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function verifyAdminToken(token) {
  if (!token) {
    throw unauthorizedError('Authentication token is required.');
  }

  // 1. Try SudhaBelur MFA-verified session JWT
  try {
    const payload = jwt.verify(token, env.sessionJwtSecret, {
      audience: 'sudhabelur-admin',
      issuer: 'sudhabelur-api',
    });
    if (!payload || !payload.mfa || !payload.adminId) {
      throw unauthorizedError('Invalid or incomplete authentication session.');
    }
    const adminUser = await db.getAdminById(payload.adminId);
    if (!adminUser) {
      throw forbiddenError('Administrator account is not on the allowlist.');
    }
    if (!adminUser.is_active || adminUser.role !== 'admin') {
      throw forbiddenError('Administrator account is inactive.');
    }
    return adminUser;
  } catch (err) {
    if (err.status === 403) throw err;
    if (!hasSupabaseAuth) {
      throw unauthorizedError('Invalid or expired session token.');
    }
  }

  // 2. Fallback: verify Supabase Auth JWT when Supabase Auth is configured
  const { data, error } = await supabaseAdminVerifier.auth.getUser(token);
  if (error || !data?.user) {
    throw unauthorizedError('Invalid or expired authentication token.');
  }

  const adminUser = await db.getAdminByAuthUserId(data.user.id);
  if (!adminUser) {
    throw forbiddenError('Authenticated user is not authorized to administer SudhaBelur.');
  }
  if (!adminUser.is_active || adminUser.role !== 'admin') {
    throw forbiddenError('Administrator access has been deactivated.');
  }

  return adminUser;
}

export async function requireAdmin(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return next(unauthorizedError('Missing Bearer authentication token.'));
    }
    const adminUser = await verifyAdminToken(match[1].trim());
    req.admin = adminUser;
    return next();
  } catch (err) {
    return next(err);
  }
}
