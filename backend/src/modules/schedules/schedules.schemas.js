import { z } from 'zod';
import { ACTIVITY_KEYS } from '../../utils/fitness.js';
import { emptyToNull, isoDate, optionalText, timeHM } from '../../utils/schemas.js';

export const scheduleSchema = z.object({
  weekday: z.coerce.number().int().min(0).max(6, 'Dia da semana inválido.'),
  activity: z.enum(ACTIVITY_KEYS, 'Atividade inválida.'),
  title: z.string().trim().min(2, 'Dê um título.').max(100),
  time: emptyToNull(timeHM),
  durationMin: emptyToNull(z.coerce.number().int().min(1).max(1440)),
  notes: optionalText(500),
  active: z.boolean().default(true),
});

export const dateQuerySchema = z.object({ date: isoDate });
