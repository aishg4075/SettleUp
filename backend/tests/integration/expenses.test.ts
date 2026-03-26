import request from 'supertest';
import { createApp } from '../../src/app';
import { createTestUser, addTestMember } from '../setup';

jest.mock('../../src/socket', () => ({
  getIO: () => ({ to: () => ({ emit: jest.fn() }) }),
  initSocket: jest.fn(),
  setIO: jest.fn(),
}));

const app = createApp();

describe('Expenses Routes', () => {
  let authToken: string;
  let userId: string;
  let groupId: string;
  let member2Id: string;
  let member2Token: string;

  beforeAll(async () => {
    const { user, token } = await createTestUser({ email: `expense-admin-${Date.now()}@test.com` });
    authToken = token;
    userId = user.id;

    const { user: user2, token: token2 } = await createTestUser({ email: `expense-member-${Date.now()}@test.com`, displayName: 'Member 2' });
    member2Id = user2.id;
    member2Token = token2;

    // Create group
    const groupRes = await request(app)
      .post('/api/groups')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ name: 'Expense Test Group' });
    groupId = groupRes.body.id;

    // Add member2
    await addTestMember(groupId, member2Id);
  });

  describe('POST /api/groups/:groupId/expenses', () => {
    it('should create an expense with splits', async () => {
      const res = await request(app)
        .post(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Dinner',
          amount: 100.0,
          category: 'food',
          splits: [
            { userId, amount: 50.0 },
            { userId: member2Id, amount: 50.0 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.description).toBe('Dinner');
      expect(parseFloat(res.body.amount)).toBe(100);
      expect(res.body.splits).toHaveLength(2);
    });

    it('should reject when splits dont equal amount', async () => {
      const res = await request(app)
        .post(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Bad Split',
          amount: 100.0,
          splits: [
            { userId, amount: 30.0 },
            { userId: member2Id, amount: 30.0 },
          ],
        });

      expect(res.status).toBe(400);
    });

    it('should reject expense with zero amount', async () => {
      const res = await request(app)
        .post(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Zero',
          amount: 0,
          splits: [{ userId, amount: 0 }],
        });

      expect(res.status).toBe(400);
    });

    it('should return 403 for non-member', async () => {
      const { token: outsiderToken } = await createTestUser({ email: `outsider-${Date.now()}@test.com` });
      const res = await request(app)
        .post(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${outsiderToken}`)
        .send({
          description: 'Outsider Expense',
          amount: 50.0,
          splits: [{ userId, amount: 50.0 }],
        });

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/groups/:groupId/expenses', () => {
    it('should list expenses with pagination', async () => {
      const res = await request(app)
        .get(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .query({ page: 1, limit: 10 });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('expenses');
      expect(res.body).toHaveProperty('total');
      expect(Array.isArray(res.body.expenses)).toBe(true);
    });
  });

  describe('GET /api/groups/:groupId/expenses/:id', () => {
    it('should return expense with splits', async () => {
      // Create expense first
      const createRes = await request(app)
        .post(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Detail Expense',
          amount: 80.0,
          splits: [
            { userId, amount: 40.0 },
            { userId: member2Id, amount: 40.0 },
          ],
        });

      const res = await request(app)
        .get(`/api/groups/${groupId}/expenses/${createRes.body.id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.description).toBe('Detail Expense');
      expect(res.body.splits).toHaveLength(2);
    });
  });

  describe('PUT /api/groups/:groupId/expenses/:id', () => {
    it('should update expense description', async () => {
      const createRes = await request(app)
        .post(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Original',
          amount: 60.0,
          splits: [
            { userId, amount: 30.0 },
            { userId: member2Id, amount: 30.0 },
          ],
        });

      const res = await request(app)
        .put(`/api/groups/${groupId}/expenses/${createRes.body.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ description: 'Updated' });

      expect(res.status).toBe(200);
      expect(res.body.description).toBe('Updated');
    });

    it('should update expense amount and splits', async () => {
      const createRes = await request(app)
        .post(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Amount Update',
          amount: 100.0,
          splits: [
            { userId, amount: 50.0 },
            { userId: member2Id, amount: 50.0 },
          ],
        });

      const res = await request(app)
        .put(`/api/groups/${groupId}/expenses/${createRes.body.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          amount: 200.0,
          splits: [
            { userId, amount: 100.0 },
            { userId: member2Id, amount: 100.0 },
          ],
        });

      expect(res.status).toBe(200);
      expect(parseFloat(res.body.amount)).toBe(200);
      expect(res.body.splits).toHaveLength(2);
    });

    it('should reject update from non-payer', async () => {
      const createRes = await request(app)
        .post(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Admin Expense',
          amount: 50.0,
          splits: [
            { userId, amount: 25.0 },
            { userId: member2Id, amount: 25.0 },
          ],
        });

      const res = await request(app)
        .put(`/api/groups/${groupId}/expenses/${createRes.body.id}`)
        .set('Authorization', `Bearer ${member2Token}`)
        .send({ description: 'Hijacked' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/groups/:groupId/expenses/:id', () => {
    it('should delete expense as payer', async () => {
      const createRes = await request(app)
        .post(`/api/groups/${groupId}/expenses`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Delete Me',
          amount: 40.0,
          splits: [
            { userId, amount: 20.0 },
            { userId: member2Id, amount: 20.0 },
          ],
        });

      const res = await request(app)
        .delete(`/api/groups/${groupId}/expenses/${createRes.body.id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(204);
    });
  });
});
