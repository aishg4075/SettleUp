import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth';
import * as groupsService from './groups.service';
import { getIO } from '../../socket';

export async function createGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const group = await groupsService.createGroup(
      req.body.name,
      authReq.user.userId,
      req.body.description,
      req.body.currency,
    );
    const members = await groupsService.getGroupMembers(group.id);
    res.status(201).json({ ...group, members });
  } catch (err) {
    next(err);
  }
}

export async function getUserGroups(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const groups = await groupsService.getUserGroups(authReq.user.userId);
    res.json(groups);
  } catch (err) {
    next(err);
  }
}

export async function getGroupById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    await groupsService.assertMember(req.params.id, authReq.user.userId);
    const group = await groupsService.getGroupById(req.params.id);
    const members = await groupsService.getGroupMembers(req.params.id);
    res.json({ ...group, members });
  } catch (err) {
    next(err);
  }
}

export async function updateGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const group = await groupsService.updateGroup(req.params.id, authReq.user.userId, req.body);
    res.json(group);
  } catch (err) {
    next(err);
  }
}

export async function deleteGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    await groupsService.deleteGroup(req.params.id, authReq.user.userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

export async function addMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const member = await groupsService.addMember(req.params.id, req.body.email, authReq.user.userId);

    try {
      getIO().to(`group:${req.params.id}`).emit('member:added', { member });
    } catch { /* socket emit failure is non-fatal */ }

    res.status(201).json(member);
  } catch (err) {
    next(err);
  }
}

export async function removeMember(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    await groupsService.removeMember(req.params.id, req.params.userId, authReq.user.userId);

    try {
      getIO().to(`group:${req.params.id}`).emit('member:removed', { userId: req.params.userId });
    } catch { /* socket emit failure is non-fatal */ }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
