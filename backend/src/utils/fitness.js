// Valores MET aproximados (Compendium of Physical Activities) por intensidade.
export const ACTIVITIES = Object.freeze({
  musculacao: { label: 'Musculação', met: [3.5, 5.0, 6.0], distance: false },
  corrida:    { label: 'Corrida',    met: [7.0, 9.8, 11.5], distance: true },
  caminhada:  { label: 'Caminhada',  met: [2.8, 3.5, 5.0], distance: true },
  futebol:    { label: 'Futebol',    met: [5.0, 7.0, 10.0], distance: false },
  ciclismo:   { label: 'Ciclismo',   met: [4.0, 6.8, 10.0], distance: true },
  natacao:    { label: 'Natação',    met: [5.8, 8.3, 10.0], distance: true },
  crossfit:   { label: 'CrossFit',   met: [5.6, 8.0, 10.0], distance: false },
  funcional:  { label: 'Funcional',  met: [4.0, 6.0, 8.0], distance: false },
  hiit:       { label: 'HIIT',       met: [6.0, 8.0, 10.0], distance: false },
  luta:       { label: 'Luta / Artes marciais', met: [5.3, 7.8, 10.3], distance: false },
  basquete:   { label: 'Basquete',   met: [4.5, 6.5, 8.0], distance: false },
  volei:      { label: 'Vôlei',      met: [3.0, 4.0, 6.0], distance: false },
  tenis:      { label: 'Tênis',      met: [5.0, 7.3, 8.0], distance: false },
  danca:      { label: 'Dança',      met: [4.5, 5.5, 7.8], distance: false },
  yoga:       { label: 'Yoga / Alongamento', met: [2.0, 2.5, 4.0], distance: false },
  escalada:   { label: 'Escalada',   met: [5.8, 7.5, 9.5], distance: false },
  outro:      { label: 'Outra atividade', met: [3.0, 4.5, 6.0], distance: false },
});
export const ACTIVITY_KEYS = Object.keys(ACTIVITIES);
export const INTENSITIES = ['leve', 'moderada', 'intensa'];
export const DEFAULT_WEIGHT_KG = 70;

/** Gasto calórico = MET × peso (kg) × horas. Corrida/caminhada usam a velocidade quando há distância. */
export function estimateCalories({ activity, durationMin, intensity = 'moderada', distanceKm, weightKg }) {
  const def = ACTIVITIES[activity] ?? ACTIVITIES.outro;
  const weight = weightKg || DEFAULT_WEIGHT_KG;
  const hours = durationMin / 60;
  let met = def.met[Math.max(0, INTENSITIES.indexOf(intensity))];
  if (distanceKm > 0 && hours > 0 && (activity === 'corrida' || activity === 'caminhada')) {
    const speed = distanceKm / hours;
    met = activity === 'corrida'
      ? Math.min(19, Math.max(6, speed * 1.02))
      : Math.min(6.5, Math.max(2.5, speed * 0.75));
  }
  return { calories: Math.round(met * weight * hours), met: Math.round(met * 10) / 10, weightUsed: weight };
}

const ACTIVITY_FACTOR = { sedentario: 1.2, leve: 1.375, moderado: 1.55, intenso: 1.725, atleta: 1.9 };
const GOAL_DELTA = { perder: -500, manter: 0, ganhar: 300 };

/** TMB (Mifflin-St Jeor), gasto diário, meta calórica e macros sugeridos. */
export function energyProfile({ weightKg, heightCm, age, sex, activityLevel = 'moderado', goal = 'manter' }) {
  if (!weightKg || !heightCm || !age || !sex) return null;
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + (sex === 'M' ? 5 : -161));
  const tdee = Math.round(bmr * (ACTIVITY_FACTOR[activityLevel] ?? 1.55));
  const target = Math.max(1200, tdee + (GOAL_DELTA[goal] ?? 0));
  const protein = Math.round(weightKg * (goal === 'ganhar' ? 2.0 : 1.8));
  const fat = Math.round(weightKg * 0.9);
  const carbs = Math.max(0, Math.round((target - protein * 4 - fat * 9) / 4));
  const heightM = heightCm / 100;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  return {
    bmr, tdee, target, bmi, bmiClass: bmiClass(bmi),
    macros: { protein_g: protein, carbs_g: carbs, fat_g: fat },
    waterMl: Math.round(weightKg * 35),
  };
}

export function bmiClass(bmi) {
  if (bmi < 18.5) return 'Abaixo do peso';
  if (bmi < 25) return 'Peso normal';
  if (bmi < 30) return 'Sobrepeso';
  if (bmi < 35) return 'Obesidade grau I';
  if (bmi < 40) return 'Obesidade grau II';
  return 'Obesidade grau III';
}

/** kcal a partir dos macronutrientes (4/4/9). */
export const kcalFromMacros = (p = 0, c = 0, f = 0) => Math.round(p * 4 + c * 4 + f * 9);
