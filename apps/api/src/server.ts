import { buildApp } from './app';
import { loadWalletConfig } from './wallet';
import { createPool } from './db/pool';
const pool = createPool();
const app = await buildApp(pool, { demoMode: process.env.DEMO_MODE === 'true', logger: true, wallet: loadWalletConfig(process.env) });
app.addHook('onClose', async () => { await pool.end(); });
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void app.close(); });
await app.listen({ port: Number(process.env.PORT ?? 3001), host: process.env.HOST ?? '0.0.0.0' });
