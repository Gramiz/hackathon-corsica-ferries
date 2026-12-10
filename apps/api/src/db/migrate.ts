import { readFile } from 'node:fs/promises';
import { createPool } from './pool';
export async function migrate(pool: ReturnType<typeof createPool>) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    for (const name of ['001_initial.sql', '002_journeys.sql', '003_accounts.sql', '004_reservations.sql', '005_vehicle_parking.sql', '006_cabin_types.sql', '007_onboard_services.sql']) {
      const existing = await client.query('SELECT 1 FROM schema_migrations WHERE name = $1', [name]);
      if (existing.rowCount) continue;
      await client.query(await readFile(new URL(`../../db/migrations/${name}`, import.meta.url), 'utf8'));
      await client.query('INSERT INTO schema_migrations(name) VALUES($1)', [name]);
    }
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
if (process.argv[1]?.endsWith('migrate.ts')) {
  const pool = createPool();
  try { await migrate(pool); console.log('Schéma PostgreSQL prêt.'); } finally { await pool.end(); }
}
