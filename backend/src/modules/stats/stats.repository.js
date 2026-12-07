import { query } from '../../db/pool.js';

export const statsRepository = {
  async workoutDatesUpTo(userId, date) {
    const { rows } = await query(
      'SELECT DISTINCT date FROM workouts WHERE user_id=$1 AND date <= $2 ORDER BY date DESC LIMIT 400', [userId, date]);
    return rows.map((r) => r.date);
  },
  async byActivityBetween(userId, from, to) {
    const { rows } = await query(
      `SELECT activity, count(*)::int AS sessions, sum(duration_min)::int AS minutes,
              sum(calories)::int AS calories, coalesce(sum(distance_km),0)::float AS distance_km
       FROM workouts WHERE user_id=$1 AND date BETWEEN $2 AND $3
       GROUP BY activity ORDER BY sessions DESC`, [userId, from, to]);
    return rows;
  },
  async lifetime(userId) {
    const { rows } = await query(
      `SELECT count(*)::int AS workouts, coalesce(sum(duration_min),0)::int AS minutes,
              coalesce(sum(calories),0)::int AS calories
       FROM workouts WHERE user_id=$1`, [userId]);
    return rows[0];
  },
};
