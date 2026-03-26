import '../../setup';
import { getPool, setPool, query, getClient, closePool } from '../../../src/config/database';
import { Pool } from 'pg';

describe('Database Config', () => {
  it('getPool should return the pool set by setPool', () => {
    const pool = getPool();
    expect(pool).toBeDefined();
  });

  it('query should execute against the pool', async () => {
    const result = await query('SELECT 1 as num');
    expect(result.rows).toBeDefined();
  });

  it('getClient should return a client with query and release', async () => {
    const client = await getClient();
    expect(client).toBeDefined();
    expect(typeof client.query).toBe('function');
    expect(typeof client.release).toBe('function');
    client.release();
  });

  it('closePool should handle null pool gracefully', async () => {
    // Save current pool, close, then restore
    const currentPool = getPool();
    await closePool();
    // Pool is now null, closePool again should be a no-op
    await closePool();
    // Restore pool for other tests
    setPool(currentPool);
  });

  it('setPool should replace the pool', () => {
    const currentPool = getPool();
    const mockPool = { query: jest.fn() } as unknown as Pool;
    setPool(mockPool);
    expect(getPool()).toBe(mockPool);
    // Restore
    setPool(currentPool);
  });
});
