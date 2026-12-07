import { withTransaction } from '../../db/pool.js';
import { AppError } from '../../utils/AppError.js';
import { ACTIVITIES, estimateCalories } from '../../utils/fitness.js';
import { photosRepository } from '../photos/photos.repository.js';
import { usersRepository } from '../users/users.repository.js';
import { workoutsRepository as repo } from './workouts.repository.js';

const toDto = (w) => ({
  id: w.id, activity: w.activity, activityLabel: ACTIVITIES[w.activity]?.label ?? w.activity,
  title: w.title, date: w.date, startTime: w.start_time, durationMin: w.duration_min,
  intensity: w.intensity, distanceKm: w.distance_km, calories: w.calories, caloriesManual: w.calories_manual,
  avgHeartRate: w.avg_heart_rate, feeling: w.feeling, notes: w.notes,
  photoCount: w.photo_count, exerciseCount: w.exercise_count,
  createdAt: w.created_at, updatedAt: w.updated_at,
});

async function withCalories(userId, data) {
  if (data.calories) return { ...data, caloriesManual: true };
  const user = await usersRepository.findById(userId);
  const { calories } = estimateCalories({ ...data, weightKg: user?.weight_kg });
  return { ...data, calories, caloriesManual: false };
}

export const workoutsService = {
  activities: () => Object.entries(ACTIVITIES).map(([key, v]) => ({ key, ...v })),

  async estimate(userId, params) {
    const user = await usersRepository.findById(userId);
    return { ...estimateCalories({ ...params, weightKg: user?.weight_kg }), usingDefaultWeight: !user?.weight_kg };
  },

  async list(userId, filters) {
    const { rows, total } = await repo.list(userId, filters);
    return { items: rows.map(toDto), total, page: filters.page, pages: Math.max(1, Math.ceil(total / filters.limit)) };
  },

  async get(userId, id) {
    const w = await repo.findById(userId, id);
    if (!w) throw AppError.notFound('Treino não encontrado.');
    const [exercises, photos] = await Promise.all([repo.exercisesOf(id), photosRepository.listByWorkout(userId, id)]);
    return {
      ...toDto(w),
      exercises: exercises.map((e) => ({ name: e.name, sets: e.sets, reps: e.reps, weightKg: e.weight_kg })),
      photos: photos.map(photosRepository.toDto),
    };
  },

  async create(userId, data) {
    const payload = await withCalories(userId, data);
    const id = await withTransaction(async (client) => {
      const newId = await repo.insert(client, userId, payload);
      await repo.replaceExercises(client, newId, payload.exercises);
      return newId;
    });
    return this.get(userId, id);
  },

  async update(userId, id, data) {
    const payload = await withCalories(userId, data);
    await withTransaction(async (client) => {
      if (!(await repo.update(client, userId, id, payload))) throw AppError.notFound('Treino não encontrado.');
      await repo.replaceExercises(client, id, payload.exercises);
    });
    return this.get(userId, id);
  },

  async remove(userId, id) {
    if (!(await repo.remove(userId, id))) throw AppError.notFound('Treino não encontrado.');
  },
};
