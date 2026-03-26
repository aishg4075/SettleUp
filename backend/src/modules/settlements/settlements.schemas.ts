import { z } from 'zod';

export const GroupIdParamSchema = z.object({
  groupId: z.string().uuid(),
});

export const SettlementCompleteParamSchema = z.object({
  groupId: z.string().uuid(),
  id: z.string().uuid(),
});
