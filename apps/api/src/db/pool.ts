import { Pool } from 'pg';
export const databaseUrl = process.env.DATABASE_URL ?? 'postgresql://corsica:local-development-only@localhost:55432/corsica';
export function createPool(connectionString = databaseUrl) { return new Pool({ connectionString, max: 10 }); }
