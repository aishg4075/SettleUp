import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  CreateGroupSchema,
  UpdateGroupSchema,
  GroupIdParamSchema,
  AddMemberSchema,
  RemoveMemberParamSchema,
} from './groups.schemas';
import * as groupsController from './groups.controller';

const router = Router();

router.post('/', requireAuth, validate(CreateGroupSchema), groupsController.createGroup);
router.get('/', requireAuth, groupsController.getUserGroups);
router.get('/:id', requireAuth, validate(GroupIdParamSchema, 'params'), groupsController.getGroupById);
router.put('/:id', requireAuth, validate(GroupIdParamSchema, 'params'), validate(UpdateGroupSchema), groupsController.updateGroup);
router.delete('/:id', requireAuth, validate(GroupIdParamSchema, 'params'), groupsController.deleteGroup);
router.post('/:id/members', requireAuth, validate(GroupIdParamSchema, 'params'), validate(AddMemberSchema), groupsController.addMember);
router.delete('/:id/members/:userId', requireAuth, validate(RemoveMemberParamSchema, 'params'), groupsController.removeMember);

export default router;
