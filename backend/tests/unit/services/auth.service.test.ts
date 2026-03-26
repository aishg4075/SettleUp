import jwt from 'jsonwebtoken';
import '../../../tests/setup';
import { findOrCreateByEmail, findOrCreateByGoogle, generateToken, verifyToken, getUserById, UserRecord } from '../../../src/modules/auth/auth.service';
import { env } from '../../../src/config/env';

const JWT_SECRET = env.JWT_SECRET;

describe('AuthService', () => {
  describe('findOrCreateByGoogle', () => {
    it('should create a new user from Google profile', async () => {
      const googleId = `google-test-${Date.now()}`;
      const user = await findOrCreateByGoogle({
        googleId,
        email: `google-${Date.now()}@gmail.com`,
        displayName: 'Google User',
        avatarUrl: 'https://example.com/avatar.jpg',
      });
      expect(user.google_id).toBe(googleId);
      expect(user.display_name).toBe('Google User');
      expect(user.avatar_url).toBe('https://example.com/avatar.jpg');
    });

    it('should return existing user on repeated Google login', async () => {
      const googleId = `google-repeat-${Date.now()}`;
      const email = `google-repeat-${Date.now()}@gmail.com`;
      const user1 = await findOrCreateByGoogle({ googleId, email, displayName: 'First' });
      const user2 = await findOrCreateByGoogle({ googleId, email, displayName: 'First' });
      expect(user1.id).toBe(user2.id);
    });
  });

  describe('findOrCreateByEmail', () => {
    it('should create a new user', async () => {
      const email = `auth-svc-${Date.now()}@test.com`;
      const user = await findOrCreateByEmail(email, 'Test User');
      expect(user.email).toBe(email);
      expect(user.display_name).toBe('Test User');
      expect(user.id).toBeDefined();
    });

    it('should return existing user on second call', async () => {
      const email = `auth-svc-repeat-${Date.now()}@test.com`;
      const user1 = await findOrCreateByEmail(email, 'User');
      const user2 = await findOrCreateByEmail(email, 'User');
      expect(user1.id).toBe(user2.id);
    });
  });

  describe('generateToken', () => {
    it('should generate a valid JWT', () => {
      const user = { id: '123', email: 'test@test.com' } as UserRecord;
      const token = generateToken(user);
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; email: string };
      expect(decoded.userId).toBe('123');
      expect(decoded.email).toBe('test@test.com');
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token', () => {
      const token = jwt.sign({ userId: '456', email: 'verify@test.com' }, JWT_SECRET);
      const decoded = verifyToken(token);
      expect(decoded.userId).toBe('456');
    });

    it('should throw for invalid token', () => {
      expect(() => verifyToken('bad-token')).toThrow();
    });
  });

  describe('getUserById', () => {
    it('should return user by id', async () => {
      const email = `getbyid-${Date.now()}@test.com`;
      const user = await findOrCreateByEmail(email, 'ById User');
      const found = await getUserById(user.id);
      expect(found).not.toBeNull();
      expect(found!.email).toBe(email);
    });

    it('should return null for non-existent id', async () => {
      const result = await getUserById('00000000-0000-0000-0000-000000000000');
      expect(result).toBeNull();
    });
  });
});
