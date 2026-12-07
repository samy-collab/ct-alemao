import { z } from 'zod';
import { isoDate, optionalText } from '../../utils/schemas.js';

export const monthQuerySchema = z.object({
  year: z.coerce.number().int().min(1970).max(2200),
  month: z.coerce.number().int().min(1).max(12),
});
const kind = z.enum(['lixo', 'descanso'], 'Marcação inválida.');
export const markSchema = z.object({ date: isoDate, kind, note: optionalText(200) });
export const unmarkSchema = z.object({ date: isoDate, kind });
