import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createApp } from '../../src/app';
import { createTestUser, createTestGroup, addTestMember, createTestExpense, pool } from '../setup';
import { env } from '../../src/config/env';

jest.mock('../../src/socket', () => ({
  getIO: () => ({ to: () => ({ emit: jest.fn() }) }),
  initSocket: jest.fn(),
  setIO: jest.fn(),
}));

const app = createApp();

describe('Settlements Routes', () => {
  let authToken: string;
  let userId: string;
  let member2Id: string;
  let member3Id: string;
  let groupId: string;

  beforeAll(async () => {
    const { user, token } = await createTestUser({ email: `settle-admin-${Date.now()}@test.com`, displayName: 'Admin' });
    authToken = token;
    userId = user.id;

    const { user: u2 } = await createTestUser({ email: `settle-m2-${Date.now()}@test.com`, displayName: 'Member 2' });
    member2Id = u2.id;

    const { user: u3 } = await createTestUser({ email: `settle-m3-${Date.now()}@test.com`, displayName: 'Member 3' });
    member3Id = u3.id;

    const group = await createTestGroup(userId, 'Settlement Group');
    groupId = group.id;
    await addTestMember(groupId, member2Id);
    await addTestMember(groupId, member3Id);

    // Create some expenses
    await createTestExpense(groupId, userId, 300, [
      { userId, amount: 100 },
      { userId: member2Id, amount: 100 },
      { userId: member3Id, amount: 100 },
    ]);
    await createTestExpense(groupId, member2Id, 150, [
      { userId, amount: 75 },
      { userId: member2Id, amount: 75 },
    ]);
  });

  describe('GET /api/groups/:groupId/balances', () => {
    it('should return balances for group', async () => {
      const res = await request(app)
        .get(`/api/groups/${groupId}/balances`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);

      // Each balance should have required fields
      for (const b of res.body) {
        expect(b).toHaveProperty('user_id');
        expect(b).toHaveProperty('display_name');
        expect(b).toHaveProperty('net_balance');
      }
    });

    it('should return 403 for non-member', async () => {
      const { token: outsiderToken } = await createTestUser({ email: `settle-outsider-${Date.now()}@test.com` });
      const res = await request(app)
        .get(`/api/groups/${groupId}/balances`)
        .set('Authorization', `Bearer ${outsiderToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/groups/:groupId/settlements', () => {
    it('should return optimized settlement plan', async () => {
      const res = await request(app)
        .get(`/api/groups/${groupId}/settlements`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);

      for (const s of res.body) {
        expect(s).toHaveProperty('from');
        expect(s).toHaveProperty('to');
        expect(s).toHaveProperty('amount');
        expect(s.amount).toBeGreaterThan(0);
      }
    });
  });

  describe('GET /api/groups/:groupId/settlements/compare', () => {
    it('should return naive vs optimized comparison', async () => {
      const res = await request(app)
        .get(`/api/groups/${groupId}/settlements/compare`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('naive');
      expect(res.body).toHaveProperty('optimized');
      expect(res.body).toHaveProperty('reductionPercent');
      expect(res.body.naive).toHaveProperty('count');
      expect(res.body.optimized).toHaveProperty('count');
      expect(res.body.optimized.count).toBeLessThanOrEqual(res.body.naive.count);
    });
  });

  describe('POST /api/groups/:groupId/settlements/:id/complete', () => {
    it('should complete a pending settlement', async () => {
      // Insert a settlement record directly
      const { rows } = await pool.query(
        `INSERT INTO settlements (group_id, from_user, to_user, amount, status)
         VALUES ($1, $2, $3, 50.00, 'pending') RETURNING *`,
        [groupId, member2Id, userId],
      );
      const settlementId = rows[0].id;

      const res = await request(app)
        .post(`/api/groups/${groupId}/settlements/${settlementId}/complete`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('completed');
    });

    it('should return 404 for already-completed settlement', async () => {
      const { rows } = await pool.query(
        `INSERT INTO settlements (group_id, from_user, to_user, amount, status, completed_at)
         VALUES ($1, $2, $3, 25.00, 'completed', NOW()) RETURNING *`,
        [groupId, member3Id, userId],
      );
      const settlementId = rows[0].id;

      const res = await request(app)
        .post(`/api/groups/${groupId}/settlements/${settlementId}/complete`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(404);
    });
  });

  describe('Auth edge cases', () => {
    it('should return 401 for expired JWT', async () => {
      const expiredToken = jwt.sign(
        { userId, email: 'test@test.com' },
        env.JWT_SECRET,
        { expiresIn: '-1s' },
      );
      const res = await request(app)
        .get(`/api/groups/${groupId}/balances`)
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
    });
  });
});
