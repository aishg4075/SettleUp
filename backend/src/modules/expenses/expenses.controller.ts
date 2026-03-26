import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth';
import { assertMember } from '../groups/groups.service';
import { getIO } from '../../socket';
import * as expensesService from './expenses.service';

export async function createExpense(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const { groupId } = req.params;
    await assertMember(groupId, authReq.user.userId);

    const expense = await expensesService.createExpense(groupId, authReq.user.userId, req.body);

    try {
      getIO().to(`group:${groupId}`).emit('expense:created', { expense });
    } catch { /* socket emit failure is non-fatal */ }

    res.status(201).json(expense);
  } catch (err) {
    next(err);
  }
}

export async function getGroupExpenses(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const { groupId } = req.params;
    await assertMember(groupId, authReq.user.userId);

    const { page, limit } = req.query as unknown as { page: number; limit: number };
    const result = await expensesService.getGroupExpenses(groupId, page, limit);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getExpenseById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const { groupId, id } = req.params;
    await assertMember(groupId, authReq.user.userId);

    const expense = await expensesService.getExpenseById(id);
    if (!expense) {
      res.status(404).json({ error: 'Expense not found', statusCode: 404 });
      return;
    }
    res.json(expense);
  } catch (err) {
    next(err);
  }
}

export async function updateExpense(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const { groupId, id } = req.params;
    await assertMember(groupId, authReq.user.userId);

    const expense = await expensesService.updateExpense(id, authReq.user.userId, req.body);

    try {
      getIO().to(`group:${groupId}`).emit('expense:updated', { expense });
    } catch { /* socket emit failure is non-fatal */ }

    res.json(expense);
  } catch (err) {
    next(err);
  }
}

export async function deleteExpense(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authReq = req as AuthenticatedRequest;
    const { groupId, id } = req.params;
    await assertMember(groupId, authReq.user.userId);

    await expensesService.deleteExpense(id, authReq.user.userId, groupId);

    try {
      getIO().to(`group:${groupId}`).emit('expense:deleted', { expenseId: id });
    } catch { /* socket emit failure is non-fatal */ }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
