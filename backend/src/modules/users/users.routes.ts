import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { SearchUsersSchema, UpdateUserSchema, UserIdParamSchema } from './users.schemas';
import * as usersController from './users.controller';

const router = Router();

router.get('/search', requireAuth, validate(SearchUsersSchema, 'query'), usersController.searchUsers);
router.get('/:id', requireAuth, validate(UserIdParamSchema, 'params'), usersController.getUserById);
router.put('/:id', requireAuth, validate(UserIdParamSchema, 'params'), validate(UpdateUserSchema), usersController.updateUser);

export default router;
