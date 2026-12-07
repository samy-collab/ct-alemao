import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { idParam } from '../../utils/schemas.js';
import { mealsController as c } from './meals.controller.js';
import { mealListSchema, mealSchema, waterSchema } from './meals.schemas.js';

export const mealsRoutes = Router()
  .get('/', validate(mealListSchema, 'query'), c.list)
  .post('/', validate(mealSchema), c.create)
  .put('/water', validate(waterSchema), c.water)
  .put('/:id', validate(idParam, 'params'), validate(mealSchema), c.update)
  .delete('/:id', validate(idParam, 'params'), c.remove);
