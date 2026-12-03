import crypto from 'node:crypto';
import { logInfo } from '../utils/logger.js';

export function requestContext(req, res, next) {
  const requestId = req.headers['x-request-id'] || crypto.randomUUID();
  req.id = String(requestId);
  res.setHeader('X-Request-Id', req.id);

  const startedAt = Date.now();
  res.on('finish', () => {
    if (req.path === '/health' || req.path === '/api/health') return;
    logInfo('HTTP request', {
      requestId: req.id,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });

  next();
}
