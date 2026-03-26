import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  CreateExpenseSchema,
  UpdateExpenseSchema,
  ExpenseParamSchema,
  GroupIdParamSchema,
  ExpenseQuerySchema,
} from './expenses.schemas';
import * as expensesController from './expenses.controller';

const router = Router({ mergeParams: true });

router.post('/', requireAuth, validate(GroupIdParamSchema, 'params'), validate(CreateExpenseSchema), expensesController.createExpense);
router.get('/', requireAuth, validate(GroupIdParamSchema, 'params'), validate(ExpenseQuerySchema, 'query'), expensesController.getGroupExpenses);
router.get('/:id', requireAuth, validate(ExpenseParamSchema, 'params'), expensesController.getExpenseById);
router.put('/:id', requireAuth, validate(ExpenseParamSchema, 'params'), validate(UpdateExpenseSchema), expensesController.updateExpense);
router.delete('/:id', requireAuth, validate(ExpenseParamSchema, 'params'), expensesController.deleteExpense);

export default router;
