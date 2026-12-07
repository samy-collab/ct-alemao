import { AppError } from '../utils/AppError.js';
import { COOKIE, verifyAccessToken } from '../utils/tokens.js';

export function requireAuth(req, _res, next) {
  const token = req.cookies?.[COOKIE.access];
  if (!token) return next(AppError.unauthorized());
  try {
    req.userId = verifyAccessToken(token).sub;
    return next();
  } catch {
    return next(AppError.unauthorized('Sessão expirada.'));
  }
}
