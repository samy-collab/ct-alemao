import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ageOn, addDays, isIsoDate, weekdayOf } from '../src/utils/dates.js';
import { energyProfile, estimateCalories, kcalFromMacros } from '../src/utils/fitness.js';
import { stripJpegMetadata } from '../src/utils/imageMeta.js';

test('estimateCalories usa MET × peso × horas', () => {
  // musculação moderada: 5.0 MET × 80 kg × 1 h = 400 kcal
  assert.equal(estimateCalories({ activity: 'musculacao', durationMin: 60, intensity: 'moderada', weightKg: 80 }).calories, 400);
});

test('corrida com distância usa a velocidade', () => {
  const r = estimateCalories({ activity: 'corrida', durationMin: 60, distanceKm: 10, weightKg: 70 });
  assert.equal(r.met, 10.2);
  assert.equal(r.calories, 714);
});

test('peso padrão quando o perfil não tem peso', () => {
  assert.equal(estimateCalories({ activity: 'futebol', durationMin: 60 }).weightUsed, 70);
});

test('energyProfile calcula TMB Mifflin-St Jeor', () => {
  const e = energyProfile({ weightKg: 80, heightCm: 180, age: 30, sex: 'M', activityLevel: 'moderado', goal: 'manter' });
  assert.equal(e.bmr, 1780); // 800 + 1125 − 150 + 5
  assert.equal(e.tdee, Math.round(1780 * 1.55));
  assert.equal(e.bmi, 24.7);
  assert.equal(energyProfile({ weightKg: 80 }), null);
});

test('kcal por macros 4/4/9', () => assert.equal(kcalFromMacros(10, 20, 5), 165));

test('datas', () => {
  assert.equal(isIsoDate('2026-02-30'), false);
  assert.equal(isIsoDate('2026-12-07'), true);
  assert.equal(weekdayOf('2026-12-07'), 1);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(ageOn('2000-12-08', '2026-12-07'), 25);
  assert.equal(ageOn('2000-12-07', '2026-12-07'), 26);
});

test('stripJpegMetadata remove o segmento EXIF (APP1)', () => {
  const app1 = Buffer.from([0xff, 0xe1, 0x00, 0x06, 0x45, 0x78, 0x69, 0x66]);
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x04, 0x01, 0x02]);
  const sos = Buffer.from([0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0xff, 0xd9]);
  const out = stripJpegMetadata(Buffer.concat([Buffer.from([0xff, 0xd8]), app1, app0, sos]));
  assert.deepEqual(out, Buffer.concat([Buffer.from([0xff, 0xd8]), app0, sos]));
});
