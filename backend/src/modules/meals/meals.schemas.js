import { z } from 'zod';
import { emptyToNull, isoDate, optionalText, timeHM } from '../../utils/schemas.js';

export const MEAL_TYPES = ['cafe', 'lanche_manha', 'almoco', 'lanche', 'jantar', 'ceia'];
const grams = z.preprocess((v) => (v === '' || v == null ? 0 : v), z.coerce.number().min(0).max(5000));

export const mealSchema = z.object({
  date: isoDate,
  mealType: z.enum(MEAL_TYPES, 'Tipo de refeição inválido.'),
  time: emptyToNull(timeHM),
  description: z.string().trim().min(2, 'Descreva a refeição.').max(200),
  calories: emptyToNull(z.coerce.number().int().min(0).max(20000)),
  proteinG: grams,
  carbsG: grams,
  fatG: grams,
  isCheat: z.boolean().default(false),
  notes: optionalText(500),
});

export const mealListSchema = z.object({ from: isoDate, to: isoDate })
  .refine((q) => q.from <= q.to, 'Período inválido.');

export const waterSchema = z.object({ date: isoDate, ml: z.coerce.number().int().min(0).max(20000) });
