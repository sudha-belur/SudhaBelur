import { createClient } from '@supabase/supabase-js';
import { env, hasSupabaseAuth } from '../config/env.js';
import { db } from '../database/index.js';
import { AppError, forbiddenError, unauthorizedError } from '../utils/errors.js';

let supabaseAdminVerifier = null;
function getSupabaseAdminVerifier() {
  if (!hasSupabaseAuth) return null;
  if (!supabaseAdminVerifier) {
    supabaseAdminVerifier = createClient(env.supabaseUrl, env.supabasePublishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseAdminVerifier;
}

let testTokenVerifier = null;

export function setTokenVerifierForTest(verifierFn) {
  if (env.nodeEnv !== 'test') {
    throw new Error('setTokenVerifierForTest is only allowed in test environment.');
  }
  testTokenVerifier = verifierFn;
}

async function verifyWithSupabase(token) {
  const verifier = getSupabaseAdminVerifier();
  if (!verifier) {
    throw unauthorizedError('Supabase Auth is not configured on the server.');
  }

  const [{ data: userData, error: userError }, { data: aalData, error: aalError }] =
    await Promise.all([
      verifier.auth.getUser(token),
      verifier.auth.mfa.getAuthenticatorAssuranceLevel(token),
    ]);

  if (userError || !userData?.user) {
    throw unauthorizedError('Invalid or expired Supabase authentication token.');
  }

  if (aalError || !aalData) {
    throw unauthorizedError('Unable to verify multi-factor authentication level.');
  }

  return {
    authUserId: userData.user.id,
    email: userData.user.email || null,
    aal: aalData.currentLevel || 'aal1',
  };
}

export async function verifyAdminToken(token) {
  if (!token) {
    throw unauthorizedError('Authentication token is required.');
  }

  const verified =
    env.nodeEnv === 'test' && testTokenVerifier
      ? await testTokenVerifier(token)
      : await verifyWithSupabase(token);

  if (!verified || !verified.authUserId) {
    throw unauthorizedError('Invalid authentication token.');
  }

  // Strictly enforce MFA at aal2: reject password-only (aal1) sessions
  if (verified.aal !== 'aal2') {
    throw new AppError(
      403,
      'MFA_REQUIRED',
      'Two-factor authentication (aal2) is required to access administrator APIs.'
    );
  }

  const adminUser = await db.getAdminByAuthUserId(verified.authUserId);
  if (!adminUser) {
    throw forbiddenError('Authenticated user is not authorized to administer SudhaBelur.');
  }
  if (!adminUser.is_active || adminUser.role !== 'admin') {
    throw forbiddenError('Administrator access has been deactivated.');
  }

  return {
    ...adminUser,
    email: verified.email || adminUser.username || null,
    aal: verified.aal,
  };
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
