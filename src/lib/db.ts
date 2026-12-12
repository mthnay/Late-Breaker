import "server-only";
import { Pool, types, type QueryResult, type QueryResultRow } from "pg";

// DATE columns stay "YYYY-MM-DD" strings instead of Dates at local midnight (no time-zone shift).
types.setTypeParser(types.builtins.DATE, (v) => v);

const globalForPg = globalThis as unknown as { __pgPool?: Pool };

function getPool(): Pool {
  if (!globalForPg.__pgPool) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL is not set. Add it to .env or your hosting panel's environment variables.");
    }
    globalForPg.__pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.DATABASE_POOL_MAX ?? 10),
    });
  }
  return globalForPg.__pgPool;
}

export async function query<T extends QueryResultRow>(text: string, params: unknown[] = []) {
  return getPool().query<T>(text, params);
}

/** Runs fn inside a transaction on one pooled connection; rolls back if it throws. */
export type TxQuery = (text: string, params?: unknown[]) => Promise<QueryResult>;

export async function withTransaction<T>(fn: (q: TxQuery) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn((text, params) => client.query(text, params));
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
