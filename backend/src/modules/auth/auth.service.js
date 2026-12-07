import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { hashToken, randomToken, signAccessToken } from '../../utils/tokens.js';
import { authRepository as repo } from './auth.repository.js';

const BCRYPT_COST = 12;
const MAX_ATTEMPTS = 5;
const LOCK_MINUTES = 15;
const INVALID = 'E-mail ou senha inválidos.';
// why: comparing against a real hash when the e-mail is unknown keeps response time
// identical, so attackers cannot enumerate registered e-mails by timing.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), BCRYPT_COST);

async function issueSession(userId, userAgent, familyId = crypto.randomUUID()) {
  const refreshToken = randomToken();
  await repo.insertRefreshToken({
    userId, familyId, userAgent,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000),
  });
  return { userId, accessToken: signAccessToken(userId), refreshToken };
}

export const authService = {
  async register({ name, email, password, birthDate }, userAgent) {
    if (await repo.findUserByEmail(email)) throw AppError.conflict('Este e-mail já está cadastrado.');
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
    const { id } = await repo.createUser({ name, email, passwordHash, birthDate });
    return issueSession(id, userAgent);
  },

  async login({ email, password }, userAgent) {
    const user = await repo.findUserByEmail(email);
    const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
    if (!user) throw AppError.unauthorized(INVALID);
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      throw AppError.locked('Conta bloqueada temporariamente por excesso de tentativas. Tente em 15 minutos.');
    }
    if (!ok) {
      await repo.registerFailedLogin(user.id, MAX_ATTEMPTS, LOCK_MINUTES);
      throw AppError.unauthorized(INVALID);
    }
    await repo.resetFailedLogins(user.id);
    repo.purgeExpired().catch(() => {});
    return issueSession(user.id, userAgent);
  },

  /** Rotates the refresh token; presenting an already-used token revokes the whole session family. */
  async refresh(refreshToken, userAgent) {
    if (!refreshToken) throw AppError.unauthorized();
    const stored = await repo.findRefreshToken(hashToken(refreshToken));
    if (!stored) throw AppError.unauthorized('Sessão inválida.');
    if (stored.revoked_at || !(await repo.revokeIfActive(stored.id))) {
      await repo.revokeFamily(stored.family_id);
      throw AppError.unauthorized('Sessão inválida. Faça login novamente.');
    }
    if (new Date(stored.expires_at) < new Date()) throw AppError.unauthorized('Sessão expirada.');
    return issueSession(stored.user_id, userAgent, stored.family_id);
  },

  async logout(refreshToken) {
    if (!refreshToken) return;
    const stored = await repo.findRefreshToken(hashToken(refreshToken));
    if (stored) await repo.revokeFamily(stored.family_id);
  },

  async verifyPassword(userId, passwordHash, password) {
    if (!(await bcrypt.compare(password, passwordHash))) throw AppError.badRequest('Senha atual incorreta.');
    return userId;
  },
  hashPassword: (password) => bcrypt.hash(password, BCRYPT_COST),
  revokeAllSessions: (userId) => repo.revokeAllForUser(userId),
};
