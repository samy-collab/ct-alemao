import { z } from 'zod';
import { emptyToNull, isoDate, optionalText } from '../../utils/schemas.js';

export const photoMetaSchema = z.object({
  caption: optionalText(200),
  workoutId: emptyToNull(z.uuid('Treino inválido.')),
  takenOn: emptyToNull(isoDate),
});

export const photoListSchema = z.object({
  workoutId: z.uuid().optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
});
