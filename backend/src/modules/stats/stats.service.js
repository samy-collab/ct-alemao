import { addDays, monthRange } from '../../utils/dates.js';
import { ACTIVITIES, energyProfile } from '../../utils/fitness.js';
import { calendarService } from '../calendar/calendar.service.js';
import { mealsService } from '../meals/meals.service.js';
import { schedulesService } from '../schedules/schedules.service.js';
import { usersService } from '../users/users.service.js';
import { statsRepository as repo } from './stats.repository.js';

function streakFrom(dates, today) {
  // why: a streak is still alive if the last workout was yesterday and today is not over yet.
  let cursor = dates[0] === today ? today : addDays(today, -1);
  let n = 0;
  for (const d of dates) {
    if (d === cursor) { n += 1; cursor = addDays(cursor, -1); } else if (d < cursor) break;
  }
  return n;
}

export const statsService = {
  async dashboard(userId, date) {
    const [y, m] = date.split('-').map(Number);
    const { first, last } = monthRange(y, m);
    const weekStart = addDays(date, -6);
    const [user, week, meals, schedule, dates, byActivity, lifetime] = await Promise.all([
      usersService.getProfile(userId),
      calendarService.range(userId, weekStart, date),
      mealsService.list(userId, { from: date, to: date }),
      schedulesService.forDate(userId, date),
      repo.workoutDatesUpTo(userId, date),
      repo.byActivityBetween(userId, first, last),
      repo.lifetime(userId),
    ]);
    const today = week[date] ?? { workouts: [], burned: 0, consumed: 0, marks: {} };
    const series = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(weekStart, i);
      return { date: d, burned: week[d]?.burned ?? 0, consumed: week[d]?.consumed ?? 0, trained: !!week[d]?.workouts.length };
    });
    const bmr = user.energy?.bmr ?? null;
    return {
      date,
      user: { name: user.name, energy: user.energy, profileComplete: !!user.energy },
      today: {
        workouts: today.workouts,
        burned: today.burned,
        consumed: meals.totals.calories,
        macros: meals.totals,
        water: meals.water[date] ?? 0,
        isCheatDay: !!today.marks.lixo,
        isRestDay: !!today.marks.descanso,
        // why: balance = ingested − (basal + exercise); negative means calorie deficit.
        balance: bmr === null ? null : meals.totals.calories - (bmr + today.burned),
        schedule,
      },
      week: series,
      streak: streakFrom(dates, date),
      month: {
        from: first, to: last,
        byActivity: byActivity.map((a) => ({ ...a, label: ACTIVITIES[a.activity]?.label ?? a.activity })),
      },
      lifetime,
    };
  },
  energy: (params) => energyProfile(params),
};
