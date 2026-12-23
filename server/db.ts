import { readFileSync } from 'node:fs';
import pg from 'pg';
import { path } from '../pipeline/files';

export type Q = <T = any>(sql: string, args?: unknown[]) => Promise<T[]>;
export interface Db { q: Q; tx: <T>(fn: (q: Q) => Promise<T>) => Promise<T>; close: () => Promise<void> }
export const SCHEMA = readFileSync(path('server/schema.sql'), 'utf8');

/** No question to the database may take longer than this. */
export const WAIT = 15_000;
export async function postgres(url: string): Promise<Db> {
  const local = /@(localhost|127\.0\.0\.1|\/)|host=\//.test(url) || !/\./.test(new URL(url).hostname);
  const pool = new pg.Pool({ connectionString: url, max: 8, ssl: local ? undefined : { rejectUnauthorized: true }, idleTimeoutMillis: 20_000, connectionTimeoutMillis: 15_000, query_timeout: WAIT + 5000,
    // Said to each new connection before its first question, not in the address: the free database's shared entrance refuses it there.
    onConnect: async (c) => { await c.query(`set statement_timeout = ${WAIT}; set idle_in_transaction_session_timeout = ${WAIT}`).catch((e) => console.error('database limits:', e.message)); } });
  pool.on('error', (e) => console.error('database connection lost:', e.message));
  const db: Db = {
    q: async (sql, args) => (await pool.query(sql, args as any[])).rows,
    tx: async (fn) => {
      const con = await pool.connect();
      try { await con.query('begin'); const out = await fn(async (sql, args) => (await con.query(sql, args as any[])).rows); await con.query('commit'); return out; }
      catch (e) { await con.query('rollback').catch(() => {}); throw e; } finally { con.release(); }
    },
    close: () => pool.end(),
  };
  // Two servers may start at once during an update: only one touches the tables at a time.
  await db.tx(async (q) => { await q('select pg_advisory_xact_lock(7421)'); await q(SCHEMA); });
  return db;
}
