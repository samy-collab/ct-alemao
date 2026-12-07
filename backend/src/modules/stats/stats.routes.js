import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { statsController as c } from './stats.controller.js';
import { dashboardSchema, energySchema } from './stats.schemas.js';

export const statsRoutes = Router()
  .get('/dashboard', validate(dashboardSchema, 'query'), c.dashboard)
  .get('/energy', validate(energySchema, 'query'), c.energy);
