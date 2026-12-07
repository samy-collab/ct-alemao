import { query } from '../../db/pool.js';

const PUBLIC = `id, name, email, birth_date, sex, weight_kg, height_cm, activity_level, goal, created_at`;

export const usersRepository = {
  async findById(id) {
    const { rows } = await query(`SELECT ${PUBLIC} FROM users WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },
  async findHashById(id) {
    const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [id]);
    return rows[0]?.password_hash ?? null;
  },
  async update(id, data) {
    const { rows } = await query(
      `UPDATE users SET name=$2, birth_date=$3, sex=$4, weight_kg=$5, height_cm=$6,
         activity_level=$7, goal=$8, updated_at=now()
       WHERE id=$1 RETURNING ${PUBLIC}`,
      [id, data.name, data.birthDate, data.sex, data.weightKg, data.heightCm, data.activityLevel, data.goal]);
    return rows[0];
  },
  async updatePassword(id, hash) {
    await query('UPDATE users SET password_hash=$2, updated_at=now() WHERE id=$1', [id, hash]);
  },
  async remove(id) {
    await query('DELETE FROM users WHERE id=$1', [id]);
  },
};
