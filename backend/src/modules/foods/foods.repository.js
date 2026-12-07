import { query } from '../../db/pool.js';

export const foodsRepository = {
  async search(term) {
    const like = `%${term.replace(/[%_\\]/g, '\\$&')}%`;
    const { rows } = await query(
      `SELECT id, name, kcal, protein_g, carbs_g, fat_g FROM foods
       WHERE lower(unaccent(name)) LIKE lower(unaccent($1)) ORDER BY name LIMIT 30`, [like]);
    return rows;
  },
};
