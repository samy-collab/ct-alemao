import { AppError } from '../../utils/AppError.js';
import { ageOn } from '../../utils/dates.js';
import { energyProfile } from '../../utils/fitness.js';
import { authService } from '../auth/auth.service.js';
import { usersRepository as repo } from './users.repository.js';

function toDto(u) {
  const age = ageOn(u.birth_date);
  return {
    id: u.id, name: u.name, email: u.email, birthDate: u.birth_date, age,
    sex: u.sex, weightKg: u.weight_kg, heightCm: u.height_cm,
    activityLevel: u.activity_level, goal: u.goal, createdAt: u.created_at,
    energy: energyProfile({
      weightKg: u.weight_kg, heightCm: u.height_cm, age, sex: u.sex,
      activityLevel: u.activity_level, goal: u.goal,
    }),
  };
}

export const usersService = {
  async getProfile(userId) {
    const user = await repo.findById(userId);
    if (!user) throw AppError.unauthorized('Usuário não encontrado.');
    return toDto(user);
  },
  async getRaw(userId) {
    const user = await repo.findById(userId);
    if (!user) throw AppError.unauthorized('Usuário não encontrado.');
    return user;
  },
  async updateProfile(userId, data) {
    return toDto(await repo.update(userId, data));
  },
  async changePassword(userId, { currentPassword, newPassword }) {
    await authService.verifyPassword(userId, await repo.findHashById(userId), currentPassword);
    await repo.updatePassword(userId, await authService.hashPassword(newPassword));
    // why: a password change must end every other session, including a possibly stolen one.
    await authService.revokeAllSessions(userId);
  },
  async deleteAccount(userId, password) {
    await authService.verifyPassword(userId, await repo.findHashById(userId), password);
    await repo.remove(userId);
  },
};
