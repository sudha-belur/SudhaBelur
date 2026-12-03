import { env } from './config/env.js';
import { createApp } from './app.js';
import { logInfo } from './utils/logger.js';

const app = createApp();

app.listen(env.port, env.host, () => {
  logInfo(`SudhaBelur API listening on http://${env.host}:${env.port}`, {
    nodeEnv: env.nodeEnv,
  });
});
