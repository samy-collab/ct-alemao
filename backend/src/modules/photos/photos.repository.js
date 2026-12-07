import { query } from '../../db/pool.js';

const COLS = 'id, workout_id, stored_name, mime_type, size_bytes, caption, taken_on, created_at';

export const photosRepository = {
  toDto: (p) => ({
    id: p.id, workoutId: p.workout_id, caption: p.caption, takenOn: p.taken_on,
    sizeBytes: p.size_bytes, createdAt: p.created_at, url: `/api/photos/${p.id}/file`,
    workoutTitle: p.workout_title ?? undefined,
  }),
  async list(userId, { workoutId, from, to }) {
    const params = [userId];
    let where = 'p.user_id = $1';
    if (workoutId) { params.push(workoutId); where += ` AND p.workout_id = $${params.length}`; }
    if (from) { params.push(from); where += ` AND p.taken_on >= $${params.length}`; }
    if (to) { params.push(to); where += ` AND p.taken_on <= $${params.length}`; }
    const { rows } = await query(
      `SELECT p.id, p.workout_id, p.stored_name, p.mime_type, p.size_bytes, p.caption, p.taken_on, p.created_at,
              w.title AS workout_title
       FROM photos p LEFT JOIN workouts w ON w.id = p.workout_id
       WHERE ${where} ORDER BY p.taken_on DESC, p.created_at DESC LIMIT 500`, params);
    return rows;
  },
  listByWorkout(userId, workoutId) {
    return this.list(userId, { workoutId });
  },
  async findById(userId, id) {
    const { rows } = await query(`SELECT ${COLS} FROM photos WHERE id=$1 AND user_id=$2`, [id, userId]);
    return rows[0] ?? null;
  },
  async insert(userId, p) {
    const { rows } = await query(
      `INSERT INTO photos (user_id, workout_id, stored_name, mime_type, size_bytes, caption, taken_on)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING ${COLS}`,
      [userId, p.workoutId, p.storedName, p.mimeType, p.sizeBytes, p.caption, p.takenOn]);
    return rows[0];
  },
  async update(userId, id, { caption, workoutId, takenOn }) {
    const { rows } = await query(
      `UPDATE photos SET caption=$3, workout_id=$4, taken_on=$5 WHERE id=$1 AND user_id=$2 RETURNING ${COLS}`,
      [id, userId, caption, workoutId, takenOn]);
    return rows[0] ?? null;
  },
  async remove(userId, id) {
    const { rows } = await query('DELETE FROM photos WHERE id=$1 AND user_id=$2 RETURNING stored_name', [id, userId]);
    return rows[0]?.stored_name ?? null;
  },
  async storedNamesOf(userId) {
    const { rows } = await query('SELECT stored_name FROM photos WHERE user_id=$1', [userId]);
    return rows.map((r) => r.stored_name);
  },
};
