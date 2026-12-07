import pg from 'pg';
import { env } from '../config/env.js';

// why: DATE columns are calendar days; without this parser node-pg turns them into
// JS Date objects at local midnight, which shifts the day when serialised to UTC.
pg.types.setTypeParser(1082, (v) => v);
// why: NUMERIC arrives as string by default; the app only stores small decimals.
pg.types.setTypeParser(1700, (v) => (v === null ? null : Number(v)));

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30_000,
  statement_timeout: 10_000,
});

export const query = (text, params) => pool.query(text, params);

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
