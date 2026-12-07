import { z } from 'zod';
import { ACTIVITY_KEYS, INTENSITIES } from '../../utils/fitness.js';
import { emptyToNull, isoDate, optionalText, timeHM } from '../../utils/schemas.js';

const activity = z.enum(ACTIVITY_KEYS, 'Atividade inválida.');
const intensity = z.enum(INTENSITIES, 'Intensidade inválida.').default('moderada');
const duration = z.coerce.number().int('Duração em minutos inteiros.').min(1, 'Duração mínima 1 min.').max(1440, 'Duração máxima 24 h.');

const exercise = z.object({
  name: z.string().trim().min(1, 'Nome do exercício obrigatório.').max(80),
  sets: emptyToNull(z.coerce.number().int().min(0).max(100)),
  reps: emptyToNull(z.coerce.number().int().min(0).max(1000)),
  weightKg: emptyToNull(z.coerce.number().min(0).max(1000)),
});

export const workoutSchema = z.object({
  activity,
  title: z.string().trim().min(2, 'Dê um título ao treino.').max(100),
  date: isoDate,
  startTime: emptyToNull(timeHM),
  durationMin: duration,
  intensity,
  distanceKm: emptyToNull(z.coerce.number().min(0).max(1000)),
  calories: emptyToNull(z.coerce.number().int().min(0).max(20000)),
  avgHeartRate: emptyToNull(z.coerce.number().int().min(30).max(250)),
  feeling: emptyToNull(z.coerce.number().int().min(1).max(5)),
  notes: optionalText(2000),
  exercises: z.array(exercise).max(50, 'Máximo de 50 exercícios.').default([]),
});

export const listQuerySchema = z.object({
  activity: activity.optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const estimateQuerySchema = z.object({
  activity,
  durationMin: duration,
  intensity,
  distanceKm: emptyToNull(z.coerce.number().min(0).max(1000)),
});
