import { z } from 'zod';
import { isoDate } from '../../utils/schemas.js';

export const dashboardSchema = z.object({ date: isoDate });
export const energySchema = z.object({
  weightKg: z.coerce.number().min(20).max(400),
  heightCm: z.coerce.number().min(80).max(260),
  age: z.coerce.number().int().min(10).max(120),
  sex: z.enum(['M', 'F']),
  activityLevel: z.enum(['sedentario', 'leve', 'moderado', 'intenso', 'atleta']).default('moderado'),
  goal: z.enum(['perder', 'manter', 'ganhar']).default('manter'),
});
