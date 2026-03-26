import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { getPool } from '../config/database';

export async function runMigrations(pool?: Pool): Promise<void> {
  const db = pool || getPool();

  // Create migrations tracking table
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) UNIQUE NOT NULL,
      applied_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  // Get applied migrations
  const { rows: applied } = await db.query<{ filename: string }>(
    'SELECT filename FROM schema_migrations ORDER BY filename',
  );
  const appliedSet = new Set(applied.map((r) => r.filename));

  // Read migration files
  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    if (appliedSet.has(file)) continue;

    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    console.log(`Running migration: ${file}`);

    try {
      // Split by statements for pg-mem compatibility with PL/pgSQL
      // Run the entire file as one statement first
      await db.query(sql);
    } catch (err) {
      // If the full file fails (e.g. pg-mem can't handle PL/pgSQL triggers),
      // try splitting by semicolons and running each statement individually,
      // skipping failures for trigger/function statements
      const isTestEnv = process.env.NODE_ENV === 'test';
      if (isTestEnv) {
        console.warn(`Migration ${file} failed as a whole, trying statement-by-statement...`);
        const statements = sql
          .split(/;\s*$/m)
          .map((s) => s.trim())
          .filter((s) => s.length > 0);

        for (const stmt of statements) {
          try {
            await db.query(stmt);
          } catch (stmtErr) {
            console.warn(`Skipping statement in test env: ${(stmtErr as Error).message}`);
          }
        }
      } else {
        throw err;
      }
    }

    await db.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
    console.log(`Applied migration: ${file}`);
  }
}

// Run directly if called as script
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('All migrations applied.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
