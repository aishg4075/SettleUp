import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth';
import { getIO } from '../../socket';
import * as settlementsService from './settlements.service';

export async function getBalances(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const balances = await settlementsService.getGroupBalances(req.params.groupId, authReq.user.userId);
    res.json(balances);
  } catch (err) {
    next(err);
  }
}

export async function getSettlements(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const settlements = await settlementsService.getOptimalSettlements(req.params.groupId, authReq.user.userId);
    res.json(settlements);
  } catch (err) {
    next(err);
  }
}

export async function getComparison(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const comparison = await settlementsService.getSettlementComparison(req.params.groupId, authReq.user.userId);
    res.json(comparison);
  } catch (err) {
    next(err);
  }
}

export async function completeSettlement(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const settlement = await settlementsService.completeSettlement(
      req.params.id,
      req.params.groupId,
      authReq.user.userId,
    );

    try {
      const balances = await settlementsService.getGroupBalances(req.params.groupId, authReq.user.userId);
      getIO().to(`group:${req.params.groupId}`).emit('settlement:completed', { settlement, updatedBalances: balances });
    } catch { /* socket emit failure is non-fatal */ }

    res.json(settlement);
  } catch (err) {
    next(err);
  }
}
