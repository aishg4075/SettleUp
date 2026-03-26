import request from 'supertest';
import { createApp } from '../../src/app';
import { createTestUser, addTestMember } from '../setup';

jest.mock('../../src/socket', () => ({
  getIO: () => ({ to: () => ({ emit: jest.fn() }) }),
  initSocket: jest.fn(),
  setIO: jest.fn(),
}));

const app = createApp();

describe('Groups Routes', () => {
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    const { user, token } = await createTestUser({ email: `group-test-${Date.now()}@test.com` });
    authToken = token;
    userId = user.id;
  });

  describe('POST /api/groups', () => {
    it('should create a group', async () => {
      const res = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Test Group', description: 'A test group' });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Test Group');
      expect(res.body.created_by).toBe(userId);
      expect(res.body.members).toHaveLength(1);
      expect(res.body.members[0].role).toBe('admin');
    });

    it('should return 401 without auth', async () => {
      const res = await request(app)
        .post('/api/groups')
        .send({ name: 'Test' });
      expect(res.status).toBe(401);
    });

    it('should return 400 with empty name', async () => {
      const res = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '' });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/groups', () => {
    it('should list user groups', async () => {
      const res = await request(app)
        .get('/api/groups')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('GET /api/groups/:id', () => {
    it('should return group with members', async () => {
      // Create a group first
      const createRes = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Detail Group' });

      const res = await request(app)
        .get(`/api/groups/${createRes.body.id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Detail Group');
      expect(res.body.members).toBeDefined();
    });

    it('should return 403 for non-member', async () => {
      const { token: otherToken } = await createTestUser({ email: `other-${Date.now()}@test.com` });
      const createRes = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Private Group' });

      const res = await request(app)
        .get(`/api/groups/${createRes.body.id}`)
        .set('Authorization', `Bearer ${otherToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/groups/:id/members', () => {
    it('should add a member by email', async () => {
      const { user: newUser } = await createTestUser({ email: `member-${Date.now()}@test.com`, displayName: 'New Member' });
      const createRes = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Member Group' });

      const res = await request(app)
        .post(`/api/groups/${createRes.body.id}/members`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ email: newUser.email });

      expect(res.status).toBe(201);
      expect(res.body.email).toBe(newUser.email);
    });

    it('should return 404 for unknown email', async () => {
      const createRes = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Unknown Member Group' });

      const res = await request(app)
        .post(`/api/groups/${createRes.body.id}/members`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ email: 'nonexistent@nowhere.com' });

      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/groups/:id', () => {
    it('should update group name as admin', async () => {
      const createRes = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Before Update' });

      const res = await request(app)
        .put(`/api/groups/${createRes.body.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'After Update' });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('After Update');
    });

    it('should reject update from non-admin member', async () => {
      const { token: memberToken, user: memberUser } = await createTestUser({ email: `update-member-${Date.now()}@test.com` });
      const createRes = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Admin Only Update' });

      await addTestMember(createRes.body.id, memberUser.id);

      const res = await request(app)
        .put(`/api/groups/${createRes.body.id}`)
        .set('Authorization', `Bearer ${memberToken}`)
        .send({ name: 'Should Fail' });

      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/groups/:id/members/:userId', () => {
    it('should remove member as admin', async () => {
      const { user: memberToRemove } = await createTestUser({ email: `removable-${Date.now()}@test.com` });
      const createRes = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Remove Member Group' });

      await addTestMember(createRes.body.id, memberToRemove.id);

      const res = await request(app)
        .delete(`/api/groups/${createRes.body.id}/members/${memberToRemove.id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(204);
    });
  });

  describe('DELETE /api/groups/:id', () => {
    it('should delete group as admin', async () => {
      const createRes = await request(app)
        .post('/api/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Delete Me' });

      const res = await request(app)
        .delete(`/api/groups/${createRes.body.id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(204);
    });
  });
});
