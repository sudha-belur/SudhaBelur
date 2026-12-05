import { createApp } from '../src/app.js';

let appInstance = null;
let initError = null;

export default function handler(req, res) {
  if (!appInstance && !initError) {
    try {
      appInstance = createApp();
    } catch (err) {
      initError = err;
      console.error('[SudhaBelur Vercel Startup Error]', err?.message || err);
    }
  }

  if (initError || !appInstance) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: {
          code: 'SERVER_INIT_ERROR',
          message: initError?.message || 'Server failed to initialize.',
        },
      })
    );
    return;
  }

  return appInstance(req, res);
}
