import { z } from 'zod';
import { emptyToNull } from '../../utils/schemas.js';
import { birthDateRule, nameRule, passwordRule } from '../auth/auth.schemas.js';

export const profileSchema = z.object({
  name: nameRule,
  birthDate: birthDateRule,
  sex: emptyToNull(z.enum(['M', 'F'], 'Sexo inválido.')),
  weightKg: emptyToNull(z.coerce.number().min(20, 'Peso mínimo 20 kg.').max(400, 'Peso máximo 400 kg.')),
  heightCm: emptyToNull(z.coerce.number().min(80, 'Altura mínima 80 cm.').max(260, 'Altura máxima 260 cm.')),
  activityLevel: z.enum(['sedentario', 'leve', 'moderado', 'intenso', 'atleta']).default('moderado'),
  goal: z.enum(['perder', 'manter', 'ganhar']).default('manter'),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, 'Informe a senha atual.').max(200),
  newPassword: passwordRule,
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, { path: ['confirmPassword'], message: 'As senhas não coincidem.' });

export const deleteAccountSchema = z.object({ password: z.string().min(1, 'Informe sua senha.').max(200) });
