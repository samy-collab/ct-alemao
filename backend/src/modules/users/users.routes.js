import { Router } from 'express';
import { authLimiter } from '../../middlewares/rateLimit.js';
import { validate } from '../../middlewares/validate.js';
import { usersController as c } from './users.controller.js';
import { deleteAccountSchema, passwordChangeSchema, profileSchema } from './users.schemas.js';

export const usersRoutes = Router()
  .put('/me', validate(profileSchema), c.update)
  .put('/me/password', authLimiter, validate(passwordChangeSchema), c.changePassword)
  .delete('/me', authLimiter, validate(deleteAccountSchema), c.remove);
