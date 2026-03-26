import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BadRequestError, UnauthorizedError } from '../../utils/errors';
import { env } from '../../config/env';
import * as authService from './auth.service';

export async function devLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (env.NODE_ENV === 'production') {
      throw new BadRequestError('Dev login not available in production');
    }

    const { email, displayName } = req.body;
    if (!email || !displayName) {
      throw new BadRequestError('Email and displayName are required');
    }

    const user = await authService.findOrCreateByEmail(email, displayName);
    const token = authService.generateToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        avatarUrl: user.avatar_url,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const user = await authService.getUserById(authReq.user.userId);

    if (!user) {
      throw new UnauthorizedError('User not found');
    }

    res.json({
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      avatarUrl: user.avatar_url,
      createdAt: user.created_at,
    });
  } catch (err) {
    next(err);
  }
}

export function logout(_req: Request, res: Response): void {
  res.clearCookie('token');
  res.json({ message: 'Logged out' });
}

export function googleCallback(req: Request, res: Response, next: NextFunction): void {
  try {
    const user = req.user as authService.UserRecord;
    if (!user) {
      throw new UnauthorizedError('Authentication failed');
    }

    const token = authService.generateToken(user);
    res.redirect(`${env.FRONTEND_URL}/auth/callback?token=${token}`);
  } catch (err) {
    next(err);
  }
}
