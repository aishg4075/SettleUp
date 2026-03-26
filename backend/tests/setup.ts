import crypto from 'crypto';
import { newDb, DataType } from 'pg-mem';
import jwt from 'jsonwebtoken';
import { Pool } from 'pg';
import { setPool } from '../src/config/database';
import { env } from '../src/config/env';

// Setup pg-mem database
const db = newDb();

// Register gen_random_uuid function using crypto.randomUUID for true uniqueness
db.public.registerFunction({
  name: 'gen_random_uuid',
  returns: DataType.uuid,
  impure: true,
  implementation: () => crypto.randomUUID(),
});

// Register NOW() function
db.public.registerFunction({
  name: 'now',
  returns: DataType.timestamptz,
  implementation: () => new Date(),
});

// Create pg-mem Pool instance and set it as the global pool
const pgAdapter = db.adapters.createPg();
const PgMemPool = pgAdapter.Pool;
const pool = new PgMemPool() as unknown as Pool;
setPool(pool);

const JWT_SECRET = env.JWT_SECRET;

// Run migrations manually (simplified for pg-mem)
async function setupSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      google_id VARCHAR(255) UNIQUE,
      email VARCHAR(255) UNIQUE NOT NULL,
      display_name VARCHAR(255) NOT NULL,
      avatar_url TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS groups (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(255) NOT NULL,
      description TEXT,
      created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      currency VARCHAR(3) DEFAULT 'INR',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS group_members (
      group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role VARCHAR(20) DEFAULT 'member',
      joined_at TIMESTAMPTZ DEFAULT NOW(),
      PRIMARY KEY (group_id, user_id)
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS expenses (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      paid_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      description VARCHAR(500) NOT NULL,
      amount DECIMAL NOT NULL,
      category VARCHAR(50) DEFAULT 'general',
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS expense_splits (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount DECIMAL NOT NULL,
      UNIQUE(expense_id, user_id)
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS settlements (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      group_id UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      from_user UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      to_user UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      amount DECIMAL NOT NULL,
      status VARCHAR(20) DEFAULT 'pending',
      completed_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
}

export async function createTestUser(overrides: Partial<{ email: string; displayName: string }> = {}) {
  const email = overrides.email || `test-${Date.now()}-${Math.random().toString(36).slice(2)}@test.com`;
  const displayName = overrides.displayName || 'Test User';
  const { rows } = await pool.query(
    `INSERT INTO users (email, display_name, google_id) VALUES ($1, $2, $3) RETURNING *`,
    [email, displayName, `google-${Date.now()}-${Math.random().toString(36).slice(2)}`],
  );
  const user = rows[0];
  const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: '1h' });
  return { user, token };
}

export async function createTestGroup(userId: string, name = 'Test Group') {
  const { rows } = await pool.query(
    `INSERT INTO groups (name, created_by) VALUES ($1, $2) RETURNING *`,
    [name, userId],
  );
  const group = rows[0];
  await pool.query(
    `INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, 'admin')`,
    [group.id, userId],
  );
  return group;
}

export async function addTestMember(groupId: string, userId: string) {
  await pool.query(
    `INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, 'member')`,
    [groupId, userId],
  );
}

export async function createTestExpense(
  groupId: string,
  paidBy: string,
  amount: number,
  splits: { userId: string; amount: number }[],
) {
  const { rows } = await pool.query(
    `INSERT INTO expenses (group_id, paid_by, description, amount) VALUES ($1, $2, 'Test expense', $3) RETURNING *`,
    [groupId, paidBy, amount],
  );
  const expense = rows[0];
  for (const split of splits) {
    await pool.query(
      `INSERT INTO expense_splits (expense_id, user_id, amount) VALUES ($1, $2, $3)`,
      [expense.id, split.userId, split.amount],
    );
  }
  return expense;
}

// Initialize schema before tests
beforeAll(async () => {
  await setupSchema();
});

export { pool };
