import { query } from '../../db/pool.js';

const COLS = `id, weekday, activity, title, to_char(time,'HH24:MI') AS time, duration_min, notes, active`;

export const schedulesRepository = {
  async list(userId) {
    const { rows } = await query(
      `SELECT ${COLS} FROM schedules WHERE user_id=$1 ORDER BY weekday, time NULLS LAST, title`, [userId]);
    return rows;
  },
  async byWeekday(userId, weekday) {
    const { rows } = await query(
      `SELECT ${COLS} FROM schedules WHERE user_id=$1 AND weekday=$2 AND active ORDER BY time NULLS LAST`,
      [userId, weekday]);
    return rows;
  },
  async insert(userId, s) {
    const { rows } = await query(
      `INSERT INTO schedules (user_id, weekday, activity, title, time, duration_min, notes, active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${COLS}`,
      [userId, s.weekday, s.activity, s.title, s.time, s.durationMin, s.notes, s.active]);
    return rows[0];
  },
  async update(userId, id, s) {
    const { rows } = await query(
      `UPDATE schedules SET weekday=$3, activity=$4, title=$5, time=$6, duration_min=$7, notes=$8, active=$9
       WHERE id=$1 AND user_id=$2 RETURNING ${COLS}`,
      [id, userId, s.weekday, s.activity, s.title, s.time, s.durationMin, s.notes, s.active]);
    return rows[0] ?? null;
  },
  async remove(userId, id) {
    return (await query('DELETE FROM schedules WHERE id=$1 AND user_id=$2', [id, userId])).rowCount === 1;
  },
};
