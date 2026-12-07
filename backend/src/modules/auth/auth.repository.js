import { query } from '../../db/pool.js';

export const authRepository = {
  async findUserByEmail(email) {
    const { rows } = await query(
      'SELECT id, password_hash, failed_logins, locked_until FROM users WHERE email = $1', [email]);
    return rows[0] ?? null;
  },
  async createUser({ name, email, passwordHash, birthDate }) {
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, birth_date) VALUES ($1,$2,$3,$4) RETURNING id`,
      [name, email, passwordHash, birthDate]);
    return rows[0];
  },
  async registerFailedLogin(userId, maxAttempts, lockMinutes) {
    await query(
      `UPDATE users SET failed_logins = failed_logins + 1,
         locked_until = CASE WHEN failed_logins + 1 >= $2 THEN now() + make_interval(mins => $3) ELSE locked_until END
       WHERE id = $1`, [userId, maxAttempts, lockMinutes]);
  },
  async resetFailedLogins(userId) {
    await query('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = $1', [userId]);
  },
  async insertRefreshToken({ userId, familyId, tokenHash, userAgent, expiresAt }) {
    await query(
      `INSERT INTO refresh_tokens (user_id, family_id, token_hash, user_agent, expires_at)
       VALUES ($1,$2,$3,$4,$5)`, [userId, familyId, tokenHash, userAgent?.slice(0, 255) ?? null, expiresAt]);
  },
  async findRefreshToken(tokenHash) {
    const { rows } = await query(
      'SELECT id, user_id, family_id, expires_at, revoked_at FROM refresh_tokens WHERE token_hash = $1', [tokenHash]);
    return rows[0] ?? null;
  },
  /** Atomically revokes one token; returns false if it was already revoked (reuse / race). */
  async revokeIfActive(id) {
    const { rowCount } = await query(
      'UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL', [id]);
    return rowCount === 1;
  },
  async revokeFamily(familyId) {
    await query('UPDATE refresh_tokens SET revoked_at = now() WHERE family_id = $1 AND revoked_at IS NULL', [familyId]);
  },
  async revokeAllForUser(userId) {
    await query('UPDATE refresh_tokens SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
  },
  async purgeExpired() {
    await query("DELETE FROM refresh_tokens WHERE expires_at < now() - interval '1 day'");
  },
};
