import { env } from './config/env.js';
import { createApp } from './app.js';
import { migrate } from './db/migrate.js';
import { pool } from './db/pool.js';

await migrate();
const server = createApp().listen(env.PORT, '127.0.0.1', () => {
  console.log(`CT Alemão API em http://127.0.0.1:${env.PORT}/api`);
});

const shutdown = () => server.close(() => pool.end().then(() => process.exit(0)));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
