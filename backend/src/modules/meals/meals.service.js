import { AppError } from '../../utils/AppError.js';
import { kcalFromMacros } from '../../utils/fitness.js';
import { mealsRepository as repo } from './meals.repository.js';

const NOT_FOUND = 'Refeição não encontrada.';
const toDto = (m) => ({
  id: m.id, date: m.date, mealType: m.meal_type, time: m.time, description: m.description,
  calories: m.calories, proteinG: m.protein_g, carbsG: m.carbs_g, fatG: m.fat_g,
  isCheat: m.is_cheat, notes: m.notes,
});
// why: when only macros are typed, calories are derived (4/4/9) so daily totals stay meaningful.
const normalize = (m) => ({ ...m, calories: m.calories ?? kcalFromMacros(m.proteinG, m.carbsG, m.fatG) });

export function totalsOf(meals) {
  const t = meals.reduce((acc, m) => ({
    calories: acc.calories + m.calories, proteinG: acc.proteinG + m.proteinG,
    carbsG: acc.carbsG + m.carbsG, fatG: acc.fatG + m.fatG,
  }), { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 });
  return { ...t, proteinG: Math.round(t.proteinG), carbsG: Math.round(t.carbsG), fatG: Math.round(t.fatG) };
}

export const mealsService = {
  async list(userId, { from, to }) {
    const [meals, water] = await Promise.all([repo.list(userId, from, to), repo.getWater(userId, from, to)]);
    const items = meals.map(toDto);
    return { items, totals: totalsOf(items), water: Object.fromEntries(water.map((w) => [w.date, w.ml])) };
  },
  create: async (userId, data) => toDto(await repo.insert(userId, normalize(data))),
  async update(userId, id, data) {
    const row = await repo.update(userId, id, normalize(data));
    if (!row) throw AppError.notFound(NOT_FOUND);
    return toDto(row);
  },
  async remove(userId, id) {
    if (!(await repo.remove(userId, id))) throw AppError.notFound(NOT_FOUND);
  },
  async setWater(userId, { date, ml }) {
    await repo.setWater(userId, date, ml);
    return { date, ml };
  },
};
