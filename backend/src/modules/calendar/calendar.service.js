import { AppError } from '../../utils/AppError.js';
import { monthRange } from '../../utils/dates.js';
import { calendarRepository as repo } from './calendar.repository.js';

export const calendarService = {
  /** Agrega treinos, refeições e marcações (dia do lixo / descanso) por dia, para um intervalo. */
  async range(userId, from, to) {
    const [workouts, meals, marks] = await Promise.all([
      repo.workoutsBetween(userId, from, to),
      repo.mealTotalsBetween(userId, from, to),
      repo.marksBetween(userId, from, to),
    ]);
    const days = {};
    const day = (d) => (days[d] ??= { workouts: [], burned: 0, consumed: 0, meals: 0, marks: {} });
    for (const w of workouts) {
      const d = day(w.date);
      d.workouts.push({ id: w.id, activity: w.activity, title: w.title, calories: w.calories, durationMin: w.duration_min });
      d.burned += w.calories;
    }
    for (const m of meals) {
      Object.assign(day(m.date), { consumed: m.calories, meals: m.meals, hasCheatMeal: m.has_cheat });
    }
    for (const k of marks) day(k.date).marks[k.kind] = { note: k.note };
    return days;
  },
  async month(userId, { year, month }) {
    const { first, last } = monthRange(year, month);
    return { from: first, to: last, days: await this.range(userId, first, last) };
  },
  mark: (userId, data) => repo.upsertMark(userId, data),
  async unmark(userId, data) {
    if (!(await repo.deleteMark(userId, data))) throw AppError.notFound('Marcação não encontrada.');
  },
};
