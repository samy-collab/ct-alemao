import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { COOKIE, safeEqual } from '../utils/tokens.js';

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Double-submit CSRF check plus Origin verification on every state-changing request.
 * hazard: removing this lets any site the user visits submit forms with their auth cookies.
 */
export function csrfProtection(req, _res, next) {
  if (SAFE.has(req.method)) return next();
  const origin = req.get('origin');
  if (origin && !env.corsOrigins.includes(origin)) return next(AppError.forbidden('Origem não permitida.'));
  const cookie = req.cookies?.[COOKIE.csrf];
  const header = req.get('x-csrf-token');
  if (!cookie || !header || !safeEqual(cookie, header)) {
    return next(AppError.forbidden('Token CSRF inválido. Recarregue a página.'));
  }
  return next();
}
