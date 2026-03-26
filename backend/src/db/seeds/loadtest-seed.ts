import { getPool } from '../../config/database';
import { runMigrations } from '../migrate';

async function loadTestSeed() {
  const pool = getPool();

  console.log('Running migrations...');
  await runMigrations(pool);

  console.log('Seeding load test data (50+ groups, up to 25 members)...');

  const startTime = Date.now();

  // Create 100 users
  const users: { id: string; email: string }[] = [];
  for (let i = 0; i < 100; i++) {
    const { rows } = await pool.query(
      `INSERT INTO users (email, display_name, google_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET display_name = $2
       RETURNING id, email`,
      [`loadtest-user-${i}@example.com`, `Load User ${i}`, `google-load-${i}`],
    );
    users.push(rows[0]);
  }
  console.log(`Created ${users.length} users in ${Date.now() - startTime}ms`);

  // Create 55 groups
  const groupCount = 55;
  for (let g = 0; g < groupCount; g++) {
    const memberCount = Math.floor(Math.random() * 21) + 5; // 5-25 members
    const shuffled = [...users].sort(() => Math.random() - 0.5);
    const groupMembers = shuffled.slice(0, memberCount);
    const creator = groupMembers[0];

    const { rows: groupRows } = await pool.query(
      `INSERT INTO groups (name, description, created_by)
       VALUES ($1, $2, $3) RETURNING id`,
      [`Load Group ${g}`, `Load test group with ${memberCount} members`, creator.id],
    );
    const groupId = groupRows[0].id;

    // Add members
    for (let m = 0; m < groupMembers.length; m++) {
      await pool.query(
        `INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3)`,
        [groupId, groupMembers[m].id, m === 0 ? 'admin' : 'member'],
      );
    }

    // Create 20-100 random expenses
    const expenseCount = Math.floor(Math.random() * 81) + 20;
    for (let e = 0; e < expenseCount; e++) {
      const payer = groupMembers[Math.floor(Math.random() * groupMembers.length)];
      const amount = Math.round((Math.random() * 5000 + 100) * 100) / 100;
      const splitCount = Math.min(Math.floor(Math.random() * groupMembers.length) + 2, groupMembers.length);
      const splitMembers = [...groupMembers].sort(() => Math.random() - 0.5).slice(0, splitCount);

      const { rows: expRows } = await pool.query(
        `INSERT INTO expenses (group_id, paid_by, description, amount, category)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [groupId, payer.id, `Expense ${e} in group ${g}`, amount, 'general'],
      );
      const expenseId = expRows[0].id;

      const perPerson = Math.round((amount / splitCount) * 100) / 100;
      for (let s = 0; s < splitMembers.length; s++) {
        const splitAmount = s === splitMembers.length - 1 ? Math.round((amount - perPerson * (splitCount - 1)) * 100) / 100 : perPerson;
        await pool.query(
          `INSERT INTO expense_splits (expense_id, user_id, amount) VALUES ($1, $2, $3)`,
          [expenseId, splitMembers[s].id, Math.abs(splitAmount)],
        );
      }
    }

    if ((g + 1) % 10 === 0) {
      console.log(`Created ${g + 1}/${groupCount} groups...`);
    }
  }

  const seedTime = Date.now() - startTime;
  console.log(`\nSeed complete in ${seedTime}ms`);
  console.log(`Created ${users.length} users, ${groupCount} groups`);

  // Benchmark materialized view refresh
  console.log('\nBenchmarking materialized view refresh...');
  const mvStart = Date.now();
  try {
    await pool.query('SELECT refresh_group_balances()');
    console.log(`MV refresh took ${Date.now() - mvStart}ms`);
  } catch {
    console.warn('MV refresh not available');
  }

  // Benchmark balance query (from MV)
  const { rows: groups } = await pool.query('SELECT id FROM groups LIMIT 1');
  if (groups.length > 0) {
    const queryStart = Date.now();
    await pool.query('SELECT * FROM mv_group_balances WHERE group_id = $1', [groups[0].id]);
    console.log(`Balance query (MV) took ${Date.now() - queryStart}ms`);
  }

  process.exit(0);
}

loadTestSeed().catch((err) => {
  console.error('Load test seed failed:', err);
  process.exit(1);
});
