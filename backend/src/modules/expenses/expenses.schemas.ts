import { z } from 'zod';

export const CreateExpenseSchema = z
  .object({
    description: z.string().min(1).max(500),
    amount: z.number().positive().multipleOf(0.01),
    category: z.string().max(50).optional().default('general'),
    splits: z
      .array(
        z.object({
          userId: z.string().uuid(),
          amount: z.number().positive().multipleOf(0.01),
        }),
      )
      .min(1),
  })
  .refine(
    (data) => {
      const splitSum = data.splits.reduce((sum, s) => sum + s.amount, 0);
      return Math.abs(splitSum - data.amount) < 0.01;
    },
    { message: 'Split amounts must equal total expense amount' },
  );

export const UpdateExpenseSchema = z
  .object({
    description: z.string().min(1).max(500).optional(),
    amount: z.number().positive().multipleOf(0.01).optional(),
    category: z.string().max(50).optional(),
    splits: z
      .array(
        z.object({
          userId: z.string().uuid(),
          amount: z.number().positive().multipleOf(0.01),
        }),
      )
      .min(1)
      .optional(),
  })
  .refine(
    (data) => {
      if (data.amount && data.splits) {
        const splitSum = data.splits.reduce((sum, s) => sum + s.amount, 0);
        return Math.abs(splitSum - data.amount) < 0.01;
      }
      return true;
    },
    { message: 'Split amounts must equal total expense amount' },
  );

export const ExpenseParamSchema = z.object({
  groupId: z.string().uuid(),
  id: z.string().uuid(),
});

export const GroupIdParamSchema = z.object({
  groupId: z.string().uuid(),
});

export const ExpenseQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
