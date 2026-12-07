import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const COOKIE = { access: 'ct_at', refresh: 'ct_rt', csrf: 'ct_csrf' };

export function signAccessToken(userId) {
  return jwt.sign({ sub: userId, typ: 'access' }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256', expiresIn: `${env.ACCESS_TOKEN_TTL_MIN}m`, issuer: 'ct-alemao',
  });
}

export function verifyAccessToken(token) {
  // invariant: pinning the algorithm list blocks "alg: none" and key-confusion tokens.
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'], issuer: 'ct-alemao' });
  if (payload.typ !== 'access') throw new Error('tipo de token inválido');
  return payload;
}

export const randomToken = (bytes = 48) => crypto.randomBytes(bytes).toString('base64url');

/** HMAC (not plain SHA) so a leaked refresh_tokens table cannot be replayed without the secret. */
export const hashToken = (token) =>
  crypto.createHmac('sha256', env.JWT_REFRESH_SECRET).update(token).digest('hex');

export function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

const base = () => ({ httpOnly: true, secure: env.isProd, sameSite: 'strict' });

export function setAuthCookies(res, accessToken, refreshToken) {
  res.cookie(COOKIE.access, accessToken, { ...base(), path: '/api', maxAge: env.ACCESS_TOKEN_TTL_MIN * 60_000 });
  res.cookie(COOKIE.refresh, refreshToken, {
    ...base(), path: '/api/auth', maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86_400_000,
  });
}

export function clearAuthCookies(res) {
  res.clearCookie(COOKIE.access, { ...base(), path: '/api' });
  res.clearCookie(COOKIE.refresh, { ...base(), path: '/api/auth' });
}

export function setCsrfCookie(res, token) {
  // why: readable by JS on purpose — the SPA echoes it in X-CSRF-Token (double-submit pattern).
  res.cookie(COOKIE.csrf, token, { httpOnly: false, secure: env.isProd, sameSite: 'strict', path: '/' });
}
