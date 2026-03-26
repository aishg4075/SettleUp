import request from 'supertest';
import { createApp } from '../../src/app';

jest.mock('../../src/socket', () => ({
  getIO: () => ({ to: () => ({ emit: jest.fn() }) }),
  initSocket: jest.fn(),
  setIO: jest.fn(),
}));

const app = createApp();

describe('Health Check', () => {
  it('GET /api/health should return ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body).toHaveProperty('timestamp');
  });

  it('should return 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
  });

  it('should not crash on malformed JSON', async () => {
    const res = await request(app)
      .post('/api/auth/dev-login')
      .set('Content-Type', 'application/json')
      .send('not valid json');
    // Server responds with an error (doesn't crash)
    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.body).toHaveProperty('error');
  });
});
