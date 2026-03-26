import { getClient, query } from '../../config/database';
import { NotFoundError, ForbiddenError, BadRequestError } from '../../utils/errors';

export interface GroupRecord {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  currency: string;
  created_at: Date;
  updated_at: Date;
}

export interface GroupMemberRecord {
  user_id: string;
  display_name: string;
  email: string;
  avatar_url: string | null;
  role: string;
  joined_at: Date;
}

export async function createGroup(
  name: string,
  createdBy: string,
  description?: string,
  currency = 'INR',
): Promise<GroupRecord> {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query<GroupRecord>(
      `INSERT INTO groups (name, description, created_by, currency)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, description || null, createdBy, currency],
    );
    const group = rows[0];

    await client.query(
      `INSERT INTO group_members (group_id, user_id, role)
       VALUES ($1, $2, 'admin')`,
      [group.id, createdBy],
    );

    await client.query('COMMIT');
    return group;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function getUserGroups(userId: string): Promise<(GroupRecord & { member_count: number })[]> {
  // Simplified query for pg-mem compatibility (no g.* with GROUP BY)
  const { rows: groupRows } = await query<GroupRecord>(
    `SELECT groups.* FROM groups
     JOIN group_members ON group_members.group_id = groups.id AND group_members.user_id = $1
     ORDER BY groups.created_at DESC`,
    [userId],
  );

  const result: (GroupRecord & { member_count: number })[] = [];
  for (const group of groupRows) {
    const { rows: countRows } = await query<{ count: string }>(
      'SELECT COUNT(*) as count FROM group_members WHERE group_id = $1',
      [group.id],
    );
    result.push({ ...group, member_count: parseInt(countRows[0].count, 10) });
  }
  return result;
}

export async function getGroupById(groupId: string): Promise<GroupRecord | null> {
  const { rows } = await query<GroupRecord>('SELECT * FROM groups WHERE id = $1', [groupId]);
  return rows[0] || null;
}

export async function getGroupMembers(groupId: string): Promise<GroupMemberRecord[]> {
  const { rows } = await query<GroupMemberRecord>(
    `SELECT u.id AS user_id, u.display_name, u.email, u.avatar_url, gm.role, gm.joined_at
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = $1
     ORDER BY gm.joined_at`,
    [groupId],
  );
  return rows;
}

export async function updateGroup(
  groupId: string,
  userId: string,
  data: { name?: string; description?: string; currency?: string },
): Promise<GroupRecord> {
  await assertAdmin(groupId, userId);

  const fields: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  if (data.name) {
    fields.push(`name = $${idx++}`);
    values.push(data.name);
  }
  if (data.description !== undefined) {
    fields.push(`description = $${idx++}`);
    values.push(data.description);
  }
  if (data.currency) {
    fields.push(`currency = $${idx++}`);
    values.push(data.currency);
  }

  if (fields.length === 0) {
    const group = await getGroupById(groupId);
    if (!group) throw new NotFoundError('Group not found');
    return group;
  }

  values.push(groupId);
  const { rows } = await query<GroupRecord>(
    `UPDATE groups SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
    values,
  );
  if (rows.length === 0) throw new NotFoundError('Group not found');
  return rows[0];
}

export async function deleteGroup(groupId: string, userId: string): Promise<void> {
  await assertAdmin(groupId, userId);
  const { rowCount } = await query('DELETE FROM groups WHERE id = $1', [groupId]);
  if (rowCount === 0) throw new NotFoundError('Group not found');
}

export async function addMember(groupId: string, email: string, addedBy: string): Promise<GroupMemberRecord> {
  await assertMember(groupId, addedBy);

  // Find user by email
  const { rows: userRows } = await query<{ id: string; display_name: string; email: string; avatar_url: string | null }>(
    'SELECT id, display_name, email, avatar_url FROM users WHERE email = $1',
    [email],
  );
  if (userRows.length === 0) throw new NotFoundError('User not found with that email');

  const user = userRows[0];

  // Check if already a member
  const { rows: existing } = await query(
    'SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, user.id],
  );
  if (existing.length > 0) throw new BadRequestError('User is already a member of this group');

  await query(
    `INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, 'member')`,
    [groupId, user.id],
  );

  return {
    user_id: user.id,
    display_name: user.display_name,
    email: user.email,
    avatar_url: user.avatar_url,
    role: 'member',
    joined_at: new Date(),
  };
}

export async function removeMember(groupId: string, userId: string, removedBy: string): Promise<void> {
  await assertAdmin(groupId, removedBy);

  if (userId === removedBy) throw new BadRequestError('Cannot remove yourself');

  const { rowCount } = await query(
    'DELETE FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, userId],
  );
  if (rowCount === 0) throw new NotFoundError('Member not found');
}

export async function isMember(groupId: string, userId: string): Promise<boolean> {
  const { rows } = await query(
    'SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2',
    [groupId, userId],
  );
  return rows.length > 0;
}

export async function assertMember(groupId: string, userId: string): Promise<void> {
  const member = await isMember(groupId, userId);
  if (!member) throw new ForbiddenError('You are not a member of this group');
}

export async function assertAdmin(groupId: string, userId: string): Promise<void> {
  const { rows } = await query(
    "SELECT 1 FROM group_members WHERE group_id = $1 AND user_id = $2 AND role = 'admin'",
    [groupId, userId],
  );
  if (rows.length === 0) throw new ForbiddenError('Admin access required');
}
