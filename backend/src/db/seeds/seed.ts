import { getPool } from '../../config/database';
import { runMigrations } from '../migrate';

async function seed() {
  const pool = getPool();

  console.log('Running migrations...');
  await runMigrations(pool);

  console.log('Seeding development data...');

  // Create 5 test users
  const users = [];
  const userEmails = [
    { email: 'alice@example.com', name: 'Alice Sharma', googleId: 'google-alice' },
    { email: 'bob@example.com', name: 'Bob Kumar', googleId: 'google-bob' },
    { email: 'carol@example.com', name: 'Carol Patel', googleId: 'google-carol' },
    { email: 'dave@example.com', name: 'Dave Singh', googleId: 'google-dave' },
    { email: 'eve@example.com', name: 'Eve Gupta', googleId: 'google-eve' },
  ];

  for (const u of userEmails) {
    const { rows } = await pool.query(
      `INSERT INTO users (email, display_name, google_id) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE SET display_name = $2 RETURNING *`,
      [u.email, u.name, u.googleId],
    );
    users.push(rows[0]);
  }

  // Create 3 groups
  const groups = [
    { name: 'Goa Trip', description: 'Weekend trip to Goa', members: [0, 1, 2, 3, 4] },
    { name: 'Monthly Rent', description: 'Flat rent split', members: [0, 1, 2] },
    { name: 'Office Lunch', description: 'Daily office lunch expenses', members: [0, 1, 3, 4] },
  ];

  for (const g of groups) {
    const creator = users[g.members[0]];
    const { rows } = await pool.query(
      `INSERT INTO groups (name, description, created_by) VALUES ($1, $2, $3) RETURNING *`,
      [g.name, g.description, creator.id],
    );
    const group = rows[0];

    // Add members
    for (const mi of g.members) {
      await pool.query(
        `INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [group.id, users[mi].id, mi === g.members[0] ? 'admin' : 'member'],
      );
    }

    // Create expenses
    const expenses = [
      { payer: 0, desc: 'Hotel booking', amount: 5000, cat: 'accommodation' },
      { payer: 1, desc: 'Dinner at beach shack', amount: 2400, cat: 'food' },
      { payer: 2, desc: 'Cab to airport', amount: 1200, cat: 'transport' },
      { payer: 0, desc: 'Groceries', amount: 800, cat: 'food' },
      { payer: 3, desc: 'Activity tickets', amount: 3000, cat: 'entertainment' },
    ];

    for (const e of expenses) {
      if (!g.members.includes(e.payer)) continue;
      const payer = users[e.payer];
      const { rows: expRows } = await pool.query(
        `INSERT INTO expenses (group_id, paid_by, description, amount, category) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [group.id, payer.id, e.desc, e.amount, e.cat],
      );
      const expense = expRows[0];

      // Equal split among group members
      const perPerson = Math.round((e.amount / g.members.length) * 100) / 100;
      for (let i = 0; i < g.members.length; i++) {
        const splitAmount = i === g.members.length - 1 ? e.amount - perPerson * (g.members.length - 1) : perPerson;
        await pool.query(
          `INSERT INTO expense_splits (expense_id, user_id, amount) VALUES ($1, $2, $3)`,
          [expense.id, users[g.members[i]].id, splitAmount],
        );
      }
    }
  }

  // Refresh materialized view
  try {
    await pool.query('SELECT refresh_group_balances()');
  } catch {
    console.warn('Could not refresh materialized view');
  }

  console.log('Seed complete!');
  console.log(`Created ${users.length} users, ${groups.length} groups`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
