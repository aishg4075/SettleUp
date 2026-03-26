import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth';
import { NotFoundError, ForbiddenError } from '../../utils/errors';
import * as usersService from './users.service';

export async function searchUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { q } = req.query as { q: string };
    const users = await usersService.searchUsers(q);
    res.json(
      users.map((u) => ({
        id: u.id,
        email: u.email,
        displayName: u.display_name,
        avatarUrl: u.avatar_url,
      })),
    );
  } catch (err) {
    next(err);
  }
}

export async function getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await usersService.getUserById(req.params.id);
    if (!user) throw new NotFoundError('User not found');
    res.json({
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      avatarUrl: user.avatar_url,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    if (authReq.user.userId !== req.params.id) {
      throw new ForbiddenError('Can only update your own profile');
    }
    const user = await usersService.updateUser(req.params.id, req.body);
    if (!user) throw new NotFoundError('User not found');
    res.json({
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      avatarUrl: user.avatar_url,
    });
  } catch (err) {
    next(err);
  }
}
