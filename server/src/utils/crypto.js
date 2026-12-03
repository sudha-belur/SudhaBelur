import crypto from 'node:crypto';

const REF_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function generateTrackingCredential() {
  // 24 bytes -> 32 base64url chars (~192 bits of entropy)
  const raw = crypto.randomBytes(24).toString('base64url');
  return `SBK-${raw}`;
}

export function hashTrackingCredential(credential, pepper) {
  return crypto
    .createHmac('sha256', pepper)
    .update(String(credential).trim())
    .digest('hex');
}

export function generateReferenceCode() {
  let code = 'SB-';
  for (let i = 0; i < 6; i += 1) {
    code += REF_ALPHABET[crypto.randomInt(0, REF_ALPHABET.length)];
  }
  return code;
}

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(otp, pepper) {
  return crypto
    .createHmac('sha256', pepper)
    .update(String(otp).trim())
    .digest('hex');
}

export function timingSafeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashPasswordScrypt(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  const derivedHex = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return timingSafeEqualHex(derivedHex, expectedHex);
}

export function slugify(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150) || 'item';
}

export function maskPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length <= 4) return '****';
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}
