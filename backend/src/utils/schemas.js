import { z } from 'zod';
import { isIsoDate } from './dates.js';

export const isoDate = z.string().refine(isIsoDate, 'Data inválida (use AAAA-MM-DD).');
export const timeHM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Horário inválido (HH:MM).');
export const optionalText = (max) =>
  z.string().trim().max(max, `Máximo de ${max} caracteres.`).optional().nullable()
    .transform((v) => (v ? v : null));
export const idParam = z.object({ id: z.uuid('ID inválido.') });
export const emptyToNull = (schema) =>
  z.preprocess((v) => (v === '' || v === undefined ? null : v), schema.nullable());
