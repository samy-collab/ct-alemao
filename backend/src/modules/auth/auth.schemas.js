import { z } from 'zod';
import { ageOn } from '../../utils/dates.js';
import { isoDate } from '../../utils/schemas.js';

export const passwordRule = z.string()
  .min(8, 'A senha precisa ter pelo menos 8 caracteres.')
  // why: bcrypt silently ignores bytes past 72, so longer passwords would give false confidence.
  .refine((p) => Buffer.byteLength(p, 'utf8') <= 72, 'A senha pode ter no máximo 72 bytes.')
  .refine((p) => /[a-z]/.test(p), 'A senha precisa de uma letra minúscula.')
  .refine((p) => /[A-Z]/.test(p), 'A senha precisa de uma letra maiúscula.')
  .refine((p) => /\d/.test(p), 'A senha precisa de um número.')
  .refine((p) => /[^A-Za-z0-9]/.test(p), 'A senha precisa de um caractere especial.');

const email = z.string().trim().toLowerCase().max(254).pipe(z.email('E-mail inválido.'));

export const nameRule = z.string().trim().min(2, 'Informe seu nome.').max(80, 'Nome muito longo.')
  .regex(/^[\p{L}][\p{L} .'-]*$/u, 'O nome deve conter apenas letras.');

export const birthDateRule = isoDate.refine((d) => {
  const age = ageOn(d);
  return age >= 10 && age <= 120;
}, 'Data de nascimento inválida (idade entre 10 e 120 anos).');

export const registerSchema = z.object({
  name: nameRule,
  email,
  password: passwordRule,
  confirmPassword: z.string(),
  birthDate: birthDateRule,
}).refine((d) => d.password === d.confirmPassword, {
  path: ['confirmPassword'], message: 'As senhas não coincidem.',
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Informe a senha.').max(200),
});
