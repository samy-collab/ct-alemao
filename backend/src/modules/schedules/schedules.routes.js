import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { idParam } from '../../utils/schemas.js';
import { schedulesController as c } from './schedules.controller.js';
import { dateQuerySchema, scheduleSchema } from './schedules.schemas.js';

export const schedulesRoutes = Router()
  .get('/', c.list)
  .get('/today', validate(dateQuerySchema, 'query'), c.today)
  .post('/', validate(scheduleSchema), c.create)
  .put('/:id', validate(idParam, 'params'), validate(scheduleSchema), c.update)
  .delete('/:id', validate(idParam, 'params'), c.remove);
