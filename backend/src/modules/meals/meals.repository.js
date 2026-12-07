import { query } from '../../db/pool.js';

const COLS = `id, date, meal_type, to_char(time,'HH24:MI') AS time, description, calories,
  protein_g, carbs_g, fat_g, is_cheat, notes`;
const VALUES = (m) => [m.date, m.mealType, m.time, m.description, m.calories, m.proteinG, m.carbsG, m.fatG, m.isCheat, m.notes];

export const mealsRepository = {
  async list(userId, from, to) {
    const { rows } = await query(
      `SELECT ${COLS} FROM meals WHERE user_id=$1 AND date BETWEEN $2 AND $3
       ORDER BY date, time NULLS LAST, array_position(ARRAY['cafe','lanche_manha','almoco','lanche','jantar','ceia'], meal_type::text)`,
      [userId, from, to]);
    return rows;
  },
  async insert(userId, m) {
    const { rows } = await query(
      `INSERT INTO meals (user_id, date, meal_type, time, description, calories, protein_g, carbs_g, fat_g, is_cheat, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING ${COLS}`, [userId, ...VALUES(m)]);
    return rows[0];
  },
  async update(userId, id, m) {
    const { rows } = await query(
      `UPDATE meals SET date=$3, meal_type=$4, time=$5, description=$6, calories=$7, protein_g=$8,
         carbs_g=$9, fat_g=$10, is_cheat=$11, notes=$12, updated_at=now()
       WHERE id=$1 AND user_id=$2 RETURNING ${COLS}`, [id, userId, ...VALUES(m)]);
    return rows[0] ?? null;
  },
  async remove(userId, id) {
    return (await query('DELETE FROM meals WHERE id=$1 AND user_id=$2', [id, userId])).rowCount === 1;
  },
  async getWater(userId, from, to) {
    const { rows } = await query('SELECT date, ml FROM water_logs WHERE user_id=$1 AND date BETWEEN $2 AND $3',
      [userId, from, to]);
    return rows;
  },
  async setWater(userId, date, ml) {
    await query(
      `INSERT INTO water_logs (user_id, date, ml) VALUES ($1,$2,$3)
       ON CONFLICT (user_id, date) DO UPDATE SET ml = EXCLUDED.ml`, [userId, date, ml]);
  },
};
