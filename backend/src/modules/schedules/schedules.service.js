import { AppError } from '../../utils/AppError.js';
import { weekdayOf } from '../../utils/dates.js';
import { ACTIVITIES } from '../../utils/fitness.js';
import { workoutsRepository } from '../workouts/workouts.repository.js';
import { schedulesRepository as repo } from './schedules.repository.js';

const NOT_FOUND = 'Item do cronograma não encontrado.';
const toDto = (s) => ({
  id: s.id, weekday: s.weekday, activity: s.activity, activityLabel: ACTIVITIES[s.activity]?.label,
  title: s.title, time: s.time, durationMin: s.duration_min, notes: s.notes, active: s.active,
});

export const schedulesService = {
  list: async (userId) => (await repo.list(userId)).map(toDto),
  create: async (userId, data) => toDto(await repo.insert(userId, data)),
  async update(userId, id, data) {
    const row = await repo.update(userId, id, data);
    if (!row) throw AppError.notFound(NOT_FOUND);
    return toDto(row);
  },
  async remove(userId, id) {
    if (!(await repo.remove(userId, id))) throw AppError.notFound(NOT_FOUND);
  },
  /** Agenda do dia; "done" = já existe treino da mesma atividade registrado nessa data. */
  async forDate(userId, date) {
    const [items, done] = await Promise.all([
      repo.byWeekday(userId, weekdayOf(date)),
      workoutsRepository.activitiesOnDate(userId, date),
    ]);
    const doneSet = new Set(done);
    return items.map((s) => ({ ...toDto(s), done: doneSet.has(s.activity) }));
  },
};
