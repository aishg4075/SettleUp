import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth, AuthenticatedRequest } from '../../../src/middleware/auth';
import { env } from '../../../src/config/env';

// Use the actual JWT secret from the env config (parsed at import time)
const JWT_SECRET = env.JWT_SECRET;

function mockReq(overrides: Partial<Request> = {}): Request {
  return {
    headers: {},
    cookies: {},
    ...overrides,
  } as Request;
}

function mockRes(): Response {
  return {} as Response;
}

describe('requireAuth middleware', () => {
  it('should throw UnauthorizedError when no token provided', () => {
    const req = mockReq();
    expect(() => requireAuth(req, mockRes(), jest.fn())).toThrow('No token provided');
  });

  it('should throw UnauthorizedError for invalid token', () => {
    const req = mockReq({ headers: { authorization: 'Bearer invalid-token' } });
    expect(() => requireAuth(req, mockRes(), jest.fn())).toThrow('Invalid token');
  });

  it('should attach user to request for valid Bearer token', () => {
    const token = jwt.sign({ userId: '123', email: 'test@test.com' }, JWT_SECRET);
    const req = mockReq({ headers: { authorization: `Bearer ${token}` } });
    const next: NextFunction = jest.fn();

    requireAuth(req, mockRes(), next);

    expect(next).toHaveBeenCalled();
    expect((req as AuthenticatedRequest).user.userId).toBe('123');
    expect((req as AuthenticatedRequest).user.email).toBe('test@test.com');
  });

  it('should read token from cookies', () => {
    const token = jwt.sign({ userId: '456', email: 'cookie@test.com' }, JWT_SECRET);
    const req = mockReq({ cookies: { token } });
    const next: NextFunction = jest.fn();

    requireAuth(req, mockRes(), next);

    expect(next).toHaveBeenCalled();
    expect((req as AuthenticatedRequest).user.userId).toBe('456');
  });

  it('should throw for expired token', () => {
    const token = jwt.sign({ userId: '123', email: 'test@test.com' }, JWT_SECRET, { expiresIn: '-1s' });
    const req = mockReq({ headers: { authorization: `Bearer ${token}` } });
    expect(() => requireAuth(req, mockRes(), jest.fn())).toThrow('Invalid token');
  });
});
