import request from 'supertest';
import { createApp } from '../../src/app';
import { createTestUser } from '../setup';

jest.mock('../../src/socket', () => ({
  getIO: () => ({ to: () => ({ emit: jest.fn() }) }),
  initSocket: jest.fn(),
  setIO: jest.fn(),
}));

const app = createApp();

describe('Users Routes', () => {
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    const { user, token } = await createTestUser({
      email: `users-route-${Date.now()}@test.com`,
      displayName: 'Route User',
    });
    authToken = token;
    userId = user.id;
  });

  describe('GET /api/users/search', () => {
    it('should search users by query', async () => {
      const res = await request(app)
        .get('/api/users/search')
        .query({ q: 'Route' })
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.some((u: { id: string }) => u.id === userId)).toBe(true);
    });

    it('should return 401 without auth', async () => {
      const res = await request(app).get('/api/users/search').query({ q: 'test' });
      expect(res.status).toBe(401);
    });

    it('should return 400 for missing query param', async () => {
      const res = await request(app)
        .get('/api/users/search')
        .set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/users/:id', () => {
    it('should return user by id', async () => {
      const res = await request(app)
        .get(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(userId);
      expect(res.body.displayName).toBe('Route User');
    });

    it('should return 404 for non-existent user', async () => {
      const res = await request(app)
        .get('/api/users/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${authToken}`);
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/users/:id', () => {
    it('should update own display name', async () => {
      const res = await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ displayName: 'Updated Name' });

      expect(res.status).toBe(200);
      expect(res.body.displayName).toBe('Updated Name');
    });

    it('should reject updating another user profile', async () => {
      const { user: otherUser } = await createTestUser();
      const res = await request(app)
        .put(`/api/users/${otherUser.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ displayName: 'Hacked' });

      expect(res.status).toBe(403);
    });
  });
});
