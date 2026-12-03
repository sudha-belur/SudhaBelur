import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env, hasTwilio } from '../../config/env.js';
import { db } from '../../database/index.js';
import {
  generateOtpCode,
  hashOtpCode,
  maskPhone,
  timingSafeEqualHex,
  verifyPasswordScrypt,
} from '../../utils/crypto.js';
import { forbiddenError, tooManyRequestsError, unauthorizedError } from '../../utils/errors.js';
import { logError, logInfo } from '../../utils/logger.js';

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const RESEND_COOLDOWN_MS = 20 * 1000;

const activeChallenges = new Map();

function pruneExpiredChallenges() {
  const now = Date.now();
  for (const [id, ch] of activeChallenges.entries()) {
    if (ch.expiresAt <= now) {
      activeChallenges.delete(id);
    }
  }
}

function normalizeIndianE164(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return phone.startsWith('+') ? phone : `+${digits}`;
}

async function sendSmsOtp({ phone, otp }) {
  const host = env.publicAppHost.replace(/^https?:\/\//, '').split(':')[0] || 'localhost';
  const body = `Your SudhaBelur admin verification code is ${otp}. Valid for 5 minutes.\n\n@${host} #${otp}`;

  if (hasTwilio) {
    const to = normalizeIndianE164(phone);
    const url = `https://api.twilio.com/2010-04-01/Accounts/${env.twilio.accountSid}/Messages.json`;
    const auth = Buffer.from(`${env.twilio.accountSid}:${env.twilio.authToken}`).toString('base64');
    const form = new URLSearchParams({
      To: to,
      From: env.twilio.fromNumber,
      Body: body,
    });
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });
    if (!res.ok) {
      const errText = await res.text();
      logError('Twilio SMS dispatch failed', { status: res.status, details: errText.slice(0, 200) });
      throw new Error('Failed to send SMS verification code.');
    }
    return { deliveryMode: 'sms' };
  }

  // Local development fallback when SMS provider is not yet configured
  logInfo('Admin 2FA SMS OTP generated (local dev mode)', {
    maskedPhone: maskPhone(phone),
    deliveryMode: 'dev_console',
  });
  if (!env.isProduction) {
    console.log(`[SudhaBelur DEV 2FA] SMS to ${maskPhone(phone)} -> Code: ${otp}`);
  }
  return { deliveryMode: 'dev_console' };
}

function verifyAdminPassword(submittedPassword) {
  if (env.admin.password) {
    const submittedBuf = Buffer.from(String(submittedPassword), 'utf8');
    const expectedBuf = Buffer.from(String(env.admin.password), 'utf8');
    if (submittedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(submittedBuf, expectedBuf);
  }
  return verifyPasswordScrypt(submittedPassword, env.admin.passwordHash);
}

export const authService = {
  async initiateLogin({ username, password }) {
    pruneExpiredChallenges();

    const submittedUser = String(username || '').trim();
    const expectedUser = env.admin.username;

    const userMatches =
      submittedUser.toLowerCase() === expectedUser.toLowerCase();
    const passwordMatches = verifyAdminPassword(password);

    if (!userMatches || !passwordMatches) {
      throw unauthorizedError('Invalid administrator credentials.');
    }

    const adminUser = await db.getAdminByUsername(expectedUser);
    if (!adminUser) {
      throw forbiddenError('Administrator account is not configured on the allowlist.');
    }
    if (!adminUser.is_active || adminUser.role !== 'admin') {
      throw forbiddenError('Administrator account is inactive.');
    }

    const phone = adminUser.phone || env.admin.phone;
    const otp = generateOtpCode();
    const challengeId = crypto.randomUUID();
    const otpHash = hashOtpCode(otp, env.trackingTokenPepper);
    const now = Date.now();

    activeChallenges.set(challengeId, {
      challengeId,
      adminId: adminUser.id,
      phone,
      otpHash,
      expiresAt: now + OTP_TTL_MS,
      lastSentAt: now,
      attempts: 0,
    });

    const { deliveryMode } = await sendSmsOtp({ phone, otp });

    return {
      challenge_id: challengeId,
      masked_phone: maskPhone(phone),
      expires_in_seconds: Math.floor(OTP_TTL_MS / 1000),
      delivery_mode: deliveryMode,
      ...(deliveryMode === 'dev_console' && !env.isProduction ? { dev_otp_preview: otp } : {}),
    };
  },

  async resendOtp({ challengeId }) {
    pruneExpiredChallenges();
    const challenge = activeChallenges.get(challengeId);
    if (!challenge) {
      throw unauthorizedError('Verification session expired. Please sign in again.');
    }
    const now = Date.now();
    if (now - challenge.lastSentAt < RESEND_COOLDOWN_MS) {
      throw tooManyRequestsError('Please wait a few seconds before requesting another code.');
    }
    const otp = generateOtpCode();
    challenge.otpHash = hashOtpCode(otp, env.trackingTokenPepper);
    challenge.expiresAt = now + OTP_TTL_MS;
    challenge.lastSentAt = now;
    challenge.attempts = 0;

    const { deliveryMode } = await sendSmsOtp({ phone: challenge.phone, otp });
    return {
      challenge_id: challenge.challengeId,
      masked_phone: maskPhone(challenge.phone),
      expires_in_seconds: Math.floor(OTP_TTL_MS / 1000),
      delivery_mode: deliveryMode,
      ...(deliveryMode === 'dev_console' && !env.isProduction ? { dev_otp_preview: otp } : {}),
    };
  },

  async verifyOtpAndIssueSession({ challengeId, otp }) {
    pruneExpiredChallenges();
    const challenge = activeChallenges.get(challengeId);
    if (!challenge) {
      throw unauthorizedError('Verification session has expired. Please sign in again.');
    }
    if (challenge.expiresAt <= Date.now()) {
      activeChallenges.delete(challengeId);
      throw unauthorizedError('Verification code has expired. Please sign in again.');
    }

    challenge.attempts += 1;
    if (challenge.attempts > MAX_OTP_ATTEMPTS) {
      activeChallenges.delete(challengeId);
      throw tooManyRequestsError('Too many invalid verification attempts. Please sign in again.');
    }

    const candidateHash = hashOtpCode(otp, env.trackingTokenPepper);
    if (!timingSafeEqualHex(candidateHash, challenge.otpHash)) {
      throw unauthorizedError('Invalid verification code.');
    }

    activeChallenges.delete(challengeId);

    const adminUser = await db.getAdminById(challenge.adminId);
    if (!adminUser || !adminUser.is_active || adminUser.role !== 'admin') {
      throw forbiddenError('Administrator account is not authorized.');
    }

    const token = jwt.sign(
      {
        sub: adminUser.auth_user_id,
        adminId: adminUser.id,
        role: adminUser.role,
        mfa: true,
      },
      env.sessionJwtSecret,
      {
        expiresIn: '8h',
        audience: 'sudhabelur-admin',
        issuer: 'sudhabelur-api',
      }
    );

    await db.recordAuditLog({
      adminUserId: adminUser.id,
      action: 'ADMIN_LOGIN',
      entityType: 'admin_user',
      entityId: adminUser.id,
      details: { mfa_method: 'sms_otp' },
    });

    return {
      token,
      expires_in_seconds: 8 * 3600,
      admin: {
        id: adminUser.id,
        username: adminUser.username,
        role: adminUser.role,
      },
    };
  },
};
