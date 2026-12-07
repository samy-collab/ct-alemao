import { query } from '../../db/pool.js';

export const calendarRepository = {
  async workoutsBetween(userId, from, to) {
    const { rows } = await query(
      `SELECT id, date, activity, title, calories, duration_min FROM workouts
       WHERE user_id=$1 AND date BETWEEN $2 AND $3 ORDER BY date, start_time NULLS LAST`, [userId, from, to]);
    return rows;
  },
  async mealTotalsBetween(userId, from, to) {
    const { rows } = await query(
      `SELECT date, sum(calories)::int AS calories, count(*)::int AS meals, bool_or(is_cheat) AS has_cheat
       FROM meals WHERE user_id=$1 AND date BETWEEN $2 AND $3 GROUP BY date`, [userId, from, to]);
    return rows;
  },
  async marksBetween(userId, from, to) {
    const { rows } = await query(
      'SELECT date, kind, note FROM day_marks WHERE user_id=$1 AND date BETWEEN $2 AND $3', [userId, from, to]);
    return rows;
  },
  async upsertMark(userId, { date, kind, note }) {
    const { rows } = await query(
      `INSERT INTO day_marks (user_id, date, kind, note) VALUES ($1,$2,$3,$4)
       ON CONFLICT (user_id, date, kind) DO UPDATE SET note = EXCLUDED.note
       RETURNING date, kind, note`, [userId, date, kind, note]);
    return rows[0];
  },
  async deleteMark(userId, { date, kind }) {
    return (await query('DELETE FROM day_marks WHERE user_id=$1 AND date=$2 AND kind=$3', [userId, date, kind]))
      .rowCount === 1;
  },
};
