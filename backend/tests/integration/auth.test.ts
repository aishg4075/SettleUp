import request from 'supertest';
import { createApp } from '../../src/app';
import '../setup';

// Mock socket.io
jest.mock('../../src/socket', () => ({
  getIO: () => ({ to: () => ({ emit: jest.fn() }) }),
  initSocket: jest.fn(),
  setIO: jest.fn(),
}));

const app = createApp();

describe('Auth Routes', () => {
  describe('POST /api/auth/dev-login', () => {
    it('should create a new user and return token', async () => {
      const res = await request(app)
        .post('/api/auth/dev-login')
        .send({ email: 'auth-test@test.com', displayName: 'Auth Test' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user).toHaveProperty('id');
      expect(res.body.user.email).toBe('auth-test@test.com');
      expect(res.body.user.displayName).toBe('Auth Test');
    });

    it('should return same user on repeated login', async () => {
      const email = `repeat-${Date.now()}@test.com`;
      const res1 = await request(app)
        .post('/api/auth/dev-login')
        .send({ email, displayName: 'Repeat User' });
      const res2 = await request(app)
        .post('/api/auth/dev-login')
        .send({ email, displayName: 'Repeat User' });

      expect(res1.body.user.id).toBe(res2.body.user.id);
    });

    it('should return 400 when email is missing', async () => {
      const res = await request(app)
        .post('/api/auth/dev-login')
        .send({ displayName: 'No Email' });

      expect(res.status).toBe(400);
    });

    it('should return 400 when displayName is missing', async () => {
      const res = await request(app)
        .post('/api/auth/dev-login')
        .send({ email: 'test@test.com' });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return current user with valid token', async () => {
      const loginRes = await request(app)
        .post('/api/auth/dev-login')
        .send({ email: `me-${Date.now()}@test.com`, displayName: 'Me User' });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${loginRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('email');
      expect(res.body).toHaveProperty('displayName');
    });

    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });

    it('should return 401 with invalid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('should return success message', async () => {
      const res = await request(app).post('/api/auth/logout');
      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Logged out');
    });
  });
});
