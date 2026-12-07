import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { calendarController as c } from './calendar.controller.js';
import { markSchema, monthQuerySchema, unmarkSchema } from './calendar.schemas.js';

export const calendarRoutes = Router()
  .get('/', validate(monthQuerySchema, 'query'), c.month)
  .put('/marks', validate(markSchema), c.mark)
  .delete('/marks', validate(unmarkSchema, 'query'), c.unmark);
