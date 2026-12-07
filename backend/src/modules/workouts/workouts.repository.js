import { query } from '../../db/pool.js';

const COLS = `id, activity, title, date, to_char(start_time,'HH24:MI') AS start_time, duration_min, intensity,
  distance_km, calories, calories_manual, avg_heart_rate, feeling, notes, created_at, updated_at`;

export const workoutsRepository = {
  async list(userId, { activity, from, to, q, page, limit }) {
    const where = ['user_id = $1'];
    const params = [userId];
    const add = (sql, v) => { params.push(v); where.push(sql.replaceAll('?', `$${params.length}`)); };
    if (activity) add('activity = ?', activity);
    if (from) add('date >= ?', from);
    if (to) add('date <= ?', to);
    // why: escaping LIKE wildcards makes the search literal, so "%" cannot match every row.
    if (q) add('(title ILIKE ? OR notes ILIKE ?)', `%${q.replace(/[%_\\]/g, '\\$&')}%`);
    const w = where.join(' AND ');
    const total = (await query(`SELECT count(*)::int AS n FROM workouts WHERE ${w}`, params)).rows[0].n;
    params.push(limit, (page - 1) * limit);
    const { rows } = await query(
      `SELECT ${COLS},
         (SELECT count(*)::int FROM photos p WHERE p.workout_id = workouts.id) AS photo_count,
         (SELECT count(*)::int FROM workout_exercises e WHERE e.workout_id = workouts.id) AS exercise_count
       FROM workouts WHERE ${w}
       ORDER BY date DESC, start_time DESC NULLS LAST, created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
    return { rows, total };
  },
  async findById(userId, id) {
    const { rows } = await query(`SELECT ${COLS} FROM workouts WHERE id=$1 AND user_id=$2`, [id, userId]);
    return rows[0] ?? null;
  },
  async exercisesOf(workoutId) {
    const { rows } = await query(
      'SELECT name, sets, reps, weight_kg FROM workout_exercises WHERE workout_id=$1 ORDER BY position', [workoutId]);
    return rows;
  },
  async insert(client, userId, w) {
    const { rows } = await client.query(
      `INSERT INTO workouts (user_id, activity, title, date, start_time, duration_min, intensity,
         distance_km, calories, calories_manual, avg_heart_rate, feeling, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
      [userId, w.activity, w.title, w.date, w.startTime, w.durationMin, w.intensity,
        w.distanceKm, w.calories, w.caloriesManual, w.avgHeartRate, w.feeling, w.notes]);
    return rows[0].id;
  },
  async update(client, userId, id, w) {
    const { rowCount } = await client.query(
      `UPDATE workouts SET activity=$3, title=$4, date=$5, start_time=$6, duration_min=$7, intensity=$8,
         distance_km=$9, calories=$10, calories_manual=$11, avg_heart_rate=$12, feeling=$13, notes=$14, updated_at=now()
       WHERE id=$1 AND user_id=$2`,
      [id, userId, w.activity, w.title, w.date, w.startTime, w.durationMin, w.intensity,
        w.distanceKm, w.calories, w.caloriesManual, w.avgHeartRate, w.feeling, w.notes]);
    return rowCount === 1;
  },
  async replaceExercises(client, workoutId, exercises) {
    await client.query('DELETE FROM workout_exercises WHERE workout_id=$1', [workoutId]);
    for (const [i, e] of exercises.entries()) {
      await client.query(
        'INSERT INTO workout_exercises (workout_id, position, name, sets, reps, weight_kg) VALUES ($1,$2,$3,$4,$5,$6)',
        [workoutId, i, e.name, e.sets, e.reps, e.weightKg]);
    }
  },
  async remove(userId, id) {
    const { rowCount } = await query('DELETE FROM workouts WHERE id=$1 AND user_id=$2', [id, userId]);
    return rowCount === 1;
  },
  async activitiesOnDate(userId, date) {
    const { rows } = await query('SELECT DISTINCT activity FROM workouts WHERE user_id=$1 AND date=$2', [userId, date]);
    return rows.map((r) => r.activity);
  },
};
