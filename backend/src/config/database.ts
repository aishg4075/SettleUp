import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { env } from './env';

let pool: Pool | null = null;

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }
  return pool;
}

export function setPool(p: Pool): void {
  pool = p;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
): Promise<QueryResult<T>> {
  return getPool().query<T>(text, params);
}

export async function getClient(): Promise<PoolClient> {
  try {
    return await getPool().connect();
  } catch {
    // Fallback for pg-mem: return pool itself as a pseudo-client
    const pool = getPool();
    return {
      query: pool.query.bind(pool),
      release: () => {},
    } as unknown as PoolClient;
  }
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
