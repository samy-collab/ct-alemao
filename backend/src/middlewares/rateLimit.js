import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const message = (msg) => ({ error: msg });
const skip = () => env.NODE_ENV === 'test';

export const apiLimiter = rateLimit({
  windowMs: 60_000, limit: 300, standardHeaders: 'draft-8', legacyHeaders: false, skip,
  message: message('Muitas requisições. Aguarde um instante.'),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60_000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, skip,
  message: message('Muitas tentativas. Tente novamente em alguns minutos.'),
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60_000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false, skip,
  message: message('Limite de uploads atingido. Tente mais tarde.'),
});
