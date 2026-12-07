import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { authLimiter } from '../../middlewares/rateLimit.js';
import { validate } from '../../middlewares/validate.js';
import { authController as c } from './auth.controller.js';
import { loginSchema, registerSchema } from './auth.schemas.js';

export const authRoutes = Router()
  .get('/csrf', c.csrf)
  .post('/register', authLimiter, validate(registerSchema), c.register)
  .post('/login', authLimiter, validate(loginSchema), c.login)
  .post('/refresh', c.refresh)
  .post('/logout', c.logout)
  .get('/me', requireAuth, c.me);
