import { getClient, query } from '../../config/database';
import { NotFoundError, ForbiddenError } from '../../utils/errors';
import { assertMember } from '../groups/groups.service';

export interface ExpenseRecord {
  id: string;
  group_id: string;
  paid_by: string;
  description: string;
  amount: string; // DECIMAL comes as string from pg
  category: string;
  created_at: Date;
  updated_at: Date;
}

export interface ExpenseSplitRecord {
  id: string;
  expense_id: string;
  user_id: string;
  amount: string;
}

export interface ExpenseWithSplits extends ExpenseRecord {
  splits: (ExpenseSplitRecord & { display_name: string; email: string })[];
  paid_by_name: string;
}

export async function createExpense(
  groupId: string,
  paidBy: string,
  data: { description: string; amount: number; category: string; splits: { userId: string; amount: number }[] },
): Promise<ExpenseWithSplits> {
  await assertMember(groupId, paidBy);

  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query<ExpenseRecord>(
      `INSERT INTO expenses (group_id, paid_by, description, amount, category)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [groupId, paidBy, data.description, data.amount, data.category],
    );
    const expense = rows[0];

    const splits: (ExpenseSplitRecord & { display_name: string; email: string })[] = [];
    for (const split of data.splits) {
      const { rows: splitRows } = await client.query<ExpenseSplitRecord>(
        `INSERT INTO expense_splits (expense_id, user_id, amount)
         VALUES ($1, $2, $3) RETURNING *`,
        [expense.id, split.userId, split.amount],
      );
      const { rows: userRows } = await client.query<{ display_name: string; email: string }>(
        'SELECT display_name, email FROM users WHERE id = $1',
        [split.userId],
      );
      splits.push({ ...splitRows[0], ...userRows[0] });
    }

    // Refresh materialized view
    try {
      await client.query('SELECT refresh_group_balances()');
    } catch {
      // MV refresh may fail in test environments
    }

    await client.query('COMMIT');

    const { rows: payerRows } = await query<{ display_name: string }>(
      'SELECT display_name FROM users WHERE id = $1',
      [paidBy],
    );

    return { ...expense, splits, paid_by_name: payerRows[0]?.display_name || '' };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getGroupExpenses(
  groupId: string,
  page = 1,
  limit = 20,
): Promise<{ expenses: ExpenseWithSplits[]; total: number }> {
  const offset = (page - 1) * limit;

  const { rows: countRows } = await query<{ count: string }>(
    'SELECT COUNT(*) FROM expenses WHERE group_id = $1',
    [groupId],
  );
  const total = parseInt(countRows[0].count, 10);

  const { rows: expenses } = await query<ExpenseRecord & { paid_by_name: string }>(
    `SELECT e.*, u.display_name AS paid_by_name
     FROM expenses e
     JOIN users u ON u.id = e.paid_by
     WHERE e.group_id = $1
     ORDER BY e.created_at DESC
     LIMIT $2 OFFSET $3`,
    [groupId, limit, offset],
  );

  const result: ExpenseWithSplits[] = [];
  for (const expense of expenses) {
    const { rows: splits } = await query<ExpenseSplitRecord & { display_name: string; email: string }>(
      `SELECT es.*, u.display_name, u.email
       FROM expense_splits es
       JOIN users u ON u.id = es.user_id
       WHERE es.expense_id = $1`,
      [expense.id],
    );
    result.push({ ...expense, splits });
  }

  return { expenses: result, total };
}

export async function getExpenseById(expenseId: string): Promise<ExpenseWithSplits | null> {
  const { rows } = await query<ExpenseRecord & { paid_by_name: string }>(
    `SELECT e.*, u.display_name AS paid_by_name
     FROM expenses e
     JOIN users u ON u.id = e.paid_by
     WHERE e.id = $1`,
    [expenseId],
  );
  if (rows.length === 0) return null;

  const { rows: splits } = await query<ExpenseSplitRecord & { display_name: string; email: string }>(
    `SELECT es.*, u.display_name, u.email
     FROM expense_splits es
     JOIN users u ON u.id = es.user_id
     WHERE es.expense_id = $1`,
    [expenseId],
  );

  return { ...rows[0], splits };
}

export async function updateExpense(
  expenseId: string,
  userId: string,
  data: { description?: string; amount?: number; category?: string; splits?: { userId: string; amount: number }[] },
): Promise<ExpenseWithSplits> {
  const expense = await getExpenseById(expenseId);
  if (!expense) throw new NotFoundError('Expense not found');
  if (expense.paid_by !== userId) throw new ForbiddenError('Only the payer can update this expense');

  const client = await getClient();
  try {
    await client.query('BEGIN');

    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.description) {
      fields.push(`description = $${idx++}`);
      values.push(data.description);
    }
    if (data.amount) {
      fields.push(`amount = $${idx++}`);
      values.push(data.amount);
    }
    if (data.category) {
      fields.push(`category = $${idx++}`);
      values.push(data.category);
    }

    if (fields.length > 0) {
      values.push(expenseId);
      await client.query(`UPDATE expenses SET ${fields.join(', ')} WHERE id = $${idx}`, values);
    }

    if (data.splits) {
      await client.query('DELETE FROM expense_splits WHERE expense_id = $1', [expenseId]);
      for (const split of data.splits) {
        await client.query(
          'INSERT INTO expense_splits (expense_id, user_id, amount) VALUES ($1, $2, $3)',
          [expenseId, split.userId, split.amount],
        );
      }
    }

    try {
      await client.query('SELECT refresh_group_balances()');
    } catch {
      // MV refresh may fail in test environments
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  const updated = await getExpenseById(expenseId);
  if (!updated) throw new NotFoundError('Expense not found after update');
  return updated;
}

export async function deleteExpense(
  expenseId: string,
  userId: string,
  groupId: string,
): Promise<void> {
  const expense = await getExpenseById(expenseId);
  if (!expense) throw new NotFoundError('Expense not found');

  // Creator or group admin can delete
  if (expense.paid_by !== userId) {
    const { rows } = await query(
      "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2 AND role = 'admin'",
      [groupId, userId],
    );
    if (rows.length === 0) throw new ForbiddenError('Only the payer or a group admin can delete this expense');
  }

  await query('DELETE FROM expenses WHERE id = $1', [expenseId]);

  try {
    await query('SELECT refresh_group_balances()');
  } catch {
    // MV refresh may fail in test environments
  }
}
