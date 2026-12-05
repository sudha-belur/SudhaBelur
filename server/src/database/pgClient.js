import pg from 'pg';
import { env, hasPostgres } from '../config/env.js';

const { Pool } = pg;

let pool = null;

export function getPool() {
  if (!hasPostgres) return null;
  if (!pool) {
    const useSsl =
      env.isProduction ||
      env.databaseUrl.includes('supabase.co') ||
      env.databaseUrl.includes('sslmode=require');

    const isServerless = Boolean(process.env.VERCEL);
    pool = new Pool({
      connectionString: env.databaseUrl,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: isServerless ? 2 : 10,
      idleTimeoutMillis: isServerless ? 10000 : 30000,
      connectionTimeoutMillis: 10000,
    });
  }
  return pool;
}

export async function query(text, params = []) {
  const p = getPool();
  if (!p) throw new Error('PostgreSQL pool is not configured.');
  return p.query(text, params);
}

export async function withTransaction(callback) {
  const p = getPool();
  if (!p) throw new Error('PostgreSQL pool is not configured.');
  const client = await p.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function checkPostgresHealth() {
  if (!hasPostgres) return { configured: false, ok: true, mode: 'local-file-store' };
  await query('select 1');
  return { configured: true, ok: true, mode: 'postgresql' };
}
