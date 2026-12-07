import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { idParam } from '../../utils/schemas.js';
import { workoutsController as c } from './workouts.controller.js';
import { estimateQuerySchema, listQuerySchema, workoutSchema } from './workouts.schemas.js';

export const workoutsRoutes = Router()
  .get('/activities', c.activities)
  .get('/estimate', validate(estimateQuerySchema, 'query'), c.estimate)
  .get('/', validate(listQuerySchema, 'query'), c.list)
  .post('/', validate(workoutSchema), c.create)
  .get('/:id', validate(idParam, 'params'), c.get)
  .put('/:id', validate(idParam, 'params'), validate(workoutSchema), c.update)
  .delete('/:id', validate(idParam, 'params'), c.remove);
