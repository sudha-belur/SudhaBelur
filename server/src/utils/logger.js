const REDACTED_KEYS = new Set([
  'password',
  'otp',
  'tracking_token',
  'trackingToken',
  'tracking_credential',
  'trackingCredential',
  'tracking_token_hash',
  'phone',
  'address',
  'additional_message',
  'additionalMessage',
  'customer_name',
  'customerName',
  'authorization',
  'token',
  'api_secret',
]);

export function sanitizeLogMeta(meta) {
  if (!meta || typeof meta !== 'object') return meta;
  if (Array.isArray(meta)) return meta.map(sanitizeLogMeta);
  const out = {};
  for (const [key, value] of Object.entries(meta)) {
    if (REDACTED_KEYS.has(key)) {
      out[key] = '[REDACTED]';
    } else if (value && typeof value === 'object') {
      out[key] = sanitizeLogMeta(value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

export function logInfo(message, meta = undefined) {
  const entry = {
    level: 'info',
    timestamp: new Date().toISOString(),
    message,
    ...(meta ? { meta: sanitizeLogMeta(meta) } : {}),
  };
  console.log(JSON.stringify(entry));
}

export function logError(message, meta = undefined) {
  const entry = {
    level: 'error',
    timestamp: new Date().toISOString(),
    message,
    ...(meta ? { meta: sanitizeLogMeta(meta) } : {}),
  };
  console.error(JSON.stringify(entry));
}
