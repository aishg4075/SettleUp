import { Request, Response, NextFunction } from 'express';
import * as authController from '../../../src/modules/auth/auth.controller';

jest.mock('../../../src/modules/auth/auth.service', () => ({
  findOrCreateByEmail: jest.fn().mockResolvedValue({
    id: 'user-1',
    email: 'test@test.com',
    display_name: 'Test',
    avatar_url: null,
  }),
  generateToken: jest.fn().mockReturnValue('mock-token'),
  getUserById: jest.fn().mockImplementation((id: string) => {
    if (id === 'user-1') {
      return Promise.resolve({
        id: 'user-1',
        email: 'test@test.com',
        display_name: 'Test',
        avatar_url: null,
        created_at: new Date(),
      });
    }
    return Promise.resolve(null);
  }),
}));

jest.mock('../../../src/config/env', () => ({
  env: {
    NODE_ENV: 'development',
    FRONTEND_URL: 'http://localhost:5173',
    JWT_SECRET: 'test',
  },
}));

function mockReq(overrides: Partial<Request> = {}): Request {
  return {
    body: {},
    user: undefined,
    ...overrides,
  } as unknown as Request;
}

function mockRes(): Response {
  const res: Partial<Response> = {
    json: jest.fn().mockReturnThis(),
    status: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis(),
    redirect: jest.fn().mockReturnThis(),
  };
  return res as Response;
}

describe('AuthController', () => {
  describe('devLogin', () => {
    it('should return 400 when email is missing', async () => {
      const req = mockReq({ body: { displayName: 'Test' } });
      const res = mockRes();
      const next: NextFunction = jest.fn();
      await authController.devLogin(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
    });
  });

  describe('getMe', () => {
    it('should return 401 when user not found', async () => {
      const req = mockReq();
      (req as unknown as { user: { userId: string; email: string } }).user = {
        userId: 'nonexistent',
        email: 'gone@test.com',
      };
      const res = mockRes();
      const next: NextFunction = jest.fn();
      await authController.getMe(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
    });
  });

  describe('googleCallback', () => {
    it('should redirect with token on success', () => {
      const mockUser = {
        id: 'user-1',
        email: 'test@test.com',
        display_name: 'Test',
      };
      const req = mockReq({ user: mockUser as unknown as Express.User });
      const res = mockRes();
      const next: NextFunction = jest.fn();
      authController.googleCallback(req, res, next);
      expect(res.redirect).toHaveBeenCalledWith(expect.stringContaining('http://localhost:5173/auth/callback?token='));
    });

    it('should call next with error when no user', () => {
      const req = mockReq({ user: undefined });
      const res = mockRes();
      const next: NextFunction = jest.fn();
      authController.googleCallback(req, res, next);
      expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401 }));
    });
  });

  describe('logout', () => {
    it('should clear cookie and return message', () => {
      const req = mockReq();
      const res = mockRes();
      authController.logout(req, res);
      expect(res.clearCookie).toHaveBeenCalledWith('token');
      expect(res.json).toHaveBeenCalledWith({ message: 'Logged out' });
    });
  });
});
