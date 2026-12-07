import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middlewares/validate.js';
import { foodsController as c } from './foods.controller.js';

const searchSchema = z.object({ q: z.string().trim().max(60).default('') });

export const foodsRoutes = Router().get('/', validate(searchSchema, 'query'), c.search);
