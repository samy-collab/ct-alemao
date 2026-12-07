import {
  Activity, Bike, CircleDot, Dumbbell, Flame, Flower2, Footprints, Goal, Mountain, Music,
  PersonStanding, Sparkles, Swords, Target, Volleyball, Waves, Zap,
} from 'lucide-react';

/** Apresentação (ícone/cor) de cada atividade; rótulos e METs vêm da API. */
export const ACTIVITY_UI = {
  musculacao: { icon: Dumbbell, color: '#ff8a00' },
  corrida: { icon: Footprints, color: '#22c55e' },
  caminhada: { icon: PersonStanding, color: '#84cc16' },
  futebol: { icon: Goal, color: '#10b981' },
  ciclismo: { icon: Bike, color: '#06b6d4' },
  natacao: { icon: Waves, color: '#3b82f6' },
  crossfit: { icon: Flame, color: '#ef4444' },
  funcional: { icon: Activity, color: '#f59e0b' },
  hiit: { icon: Zap, color: '#facc15' },
  luta: { icon: Swords, color: '#dc2626' },
  basquete: { icon: CircleDot, color: '#f97316' },
  volei: { icon: Volleyball, color: '#eab308' },
  tenis: { icon: Target, color: '#a3e635' },
  danca: { icon: Music, color: '#ec4899' },
  yoga: { icon: Flower2, color: '#a855f7' },
  escalada: { icon: Mountain, color: '#8b5cf6' },
  outro: { icon: Sparkles, color: '#94a3b8' },
};

export const activityUi = (key) => ACTIVITY_UI[key] ?? ACTIVITY_UI.outro;
export const STRENGTH_ACTIVITIES = new Set(['musculacao', 'crossfit', 'funcional', 'hiit']);
export const INTENSITY_LABEL = { leve: 'Leve', moderada: 'Moderada', intensa: 'Intensa' };

export const MEAL_TYPES = [
  { key: 'cafe', label: 'Café da manhã' },
  { key: 'lanche_manha', label: 'Lanche da manhã' },
  { key: 'almoco', label: 'Almoço' },
  { key: 'lanche', label: 'Lanche da tarde' },
  { key: 'jantar', label: 'Jantar' },
  { key: 'ceia', label: 'Ceia' },
];
export const mealLabel = (k) => MEAL_TYPES.find((m) => m.key === k)?.label ?? k;
