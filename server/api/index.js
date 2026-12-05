let appInstance = null;
let initError = null;

async function getApp() {
  if (appInstance) return appInstance;
  if (initError) throw initError;
  try {
    const { createApp } = await import('../src/app.js');
    appInstance = createApp();
    return appInstance;
  } catch (err) {
    initError = err;
    console.error('[SudhaBelur Vercel Startup Error]', err?.stack || err?.message || err);
    throw err;
  }
}

export default async function handler(req, res) {
  try {
    const app = await getApp();
    await new Promise((resolve, reject) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      res.once('error', reject);
      app(req, res);
    });
  } catch (err) {
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: {
            code: 'SERVER_INIT_ERROR',
            message: err?.message || 'Server failed to initialize.',
          },
        })
      );
    }
  }
}
