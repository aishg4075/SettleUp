import jwt from 'jsonwebtoken';
import { query } from '../../config/database';
import { env } from '../../config/env';

export interface UserRecord {
  id: string;
  google_id: string | null;
  email: string;
  display_name: string;
  avatar_url: string | null;
  created_at: Date;
  updated_at: Date;
}

export async function findOrCreateByGoogle(profile: {
  googleId: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
}): Promise<UserRecord> {
  // Try to find existing user
  const { rows } = await query<UserRecord>(
    'SELECT * FROM users WHERE google_id = $1',
    [profile.googleId],
  );

  if (rows.length > 0) {
    return rows[0];
  }

  // Create new user
  const { rows: newRows } = await query<UserRecord>(
    `INSERT INTO users (google_id, email, display_name, avatar_url)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO UPDATE SET google_id = $1, display_name = $3, avatar_url = $4
     RETURNING *`,
    [profile.googleId, profile.email, profile.displayName, profile.avatarUrl || null],
  );

  return newRows[0];
}

export async function findOrCreateByEmail(
  email: string,
  displayName: string,
): Promise<UserRecord> {
  const { rows } = await query<UserRecord>('SELECT * FROM users WHERE email = $1', [email]);

  if (rows.length > 0) {
    return rows[0];
  }

  const { rows: newRows } = await query<UserRecord>(
    `INSERT INTO users (email, display_name, google_id)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [email, displayName, `dev-${Date.now()}`],
  );

  return newRows[0];
}

export function generateToken(user: UserRecord): string {
  return jwt.sign({ userId: user.id, email: user.email }, env.JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): { userId: string; email: string } {
  return jwt.verify(token, env.JWT_SECRET) as { userId: string; email: string };
}

export async function getUserById(userId: string): Promise<UserRecord | null> {
  const { rows } = await query<UserRecord>('SELECT * FROM users WHERE id = $1', [userId]);
  return rows[0] || null;
}
