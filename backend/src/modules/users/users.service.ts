import { query } from '../../config/database';
import { UserRecord } from '../auth/auth.service';

export async function searchUsers(searchQuery: string): Promise<UserRecord[]> {
  const { rows } = await query<UserRecord>(
    `SELECT * FROM users
     WHERE email ILIKE $1 OR display_name ILIKE $1
     LIMIT 20`,
    [`%${searchQuery}%`],
  );
  return rows;
}

export async function getUserById(id: string): Promise<UserRecord | null> {
  const { rows } = await query<UserRecord>('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function getUserByEmail(email: string): Promise<UserRecord | null> {
  const { rows } = await query<UserRecord>('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

export async function updateUser(
  id: string,
  data: { displayName?: string; avatarUrl?: string },
): Promise<UserRecord | null> {
  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (data.displayName) {
    fields.push(`display_name = $${idx++}`);
    values.push(data.displayName);
  }
  if (data.avatarUrl) {
    fields.push(`avatar_url = $${idx++}`);
    values.push(data.avatarUrl);
  }

  if (fields.length === 0) return getUserById(id);

  values.push(id);
  const { rows } = await query<UserRecord>(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values,
  );
  return rows[0] || null;
}
