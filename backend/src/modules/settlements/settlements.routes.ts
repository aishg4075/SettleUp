import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { GroupIdParamSchema, SettlementCompleteParamSchema } from './settlements.schemas';
import * as settlementsController from './settlements.controller';

const router = Router({ mergeParams: true });

router.get(
  '/balances',
  requireAuth,
  validate(GroupIdParamSchema, 'params'),
  settlementsController.getBalances,
);

router.get(
  '/settlements',
  requireAuth,
  validate(GroupIdParamSchema, 'params'),
  settlementsController.getSettlements,
);

router.get(
  '/settlements/compare',
  requireAuth,
  validate(GroupIdParamSchema, 'params'),
  settlementsController.getComparison,
);

router.post(
  '/settlements/:id/complete',
  requireAuth,
  validate(SettlementCompleteParamSchema, 'params'),
  settlementsController.completeSettlement,
);

export default router;
