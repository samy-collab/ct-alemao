import { Router } from 'express';
import { requireAuth } from './middlewares/auth.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { calendarRoutes } from './modules/calendar/calendar.routes.js';
import { foodsRoutes } from './modules/foods/foods.routes.js';
import { mealsRoutes } from './modules/meals/meals.routes.js';
import { photosRoutes } from './modules/photos/photos.routes.js';
import { schedulesRoutes } from './modules/schedules/schedules.routes.js';
import { statsRoutes } from './modules/stats/stats.routes.js';
import { usersRoutes } from './modules/users/users.routes.js';
import { workoutsRoutes } from './modules/workouts/workouts.routes.js';

export const routes = Router()
  .get('/health', (_req, res) => res.json({ status: 'ok' }))
  .use('/auth', authRoutes)
  // invariant: every router mounted below is reachable only with a valid access token.
  .use(requireAuth)
  .use('/users', usersRoutes)
  .use('/workouts', workoutsRoutes)
  .use('/photos', photosRoutes)
  .use('/schedules', schedulesRoutes)
  .use('/meals', mealsRoutes)
  .use('/foods', foodsRoutes)
  .use('/calendar', calendarRoutes)
  .use('/stats', statsRoutes);
