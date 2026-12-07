import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { ageOn } from '../src/utils/dates.js';

process.env.NODE_ENV = 'test';
const { createApp } = await import('../src/app.js');
const { migrate } = await import('../src/db/migrate.js');
const { pool } = await import('../src/db/pool.js');
const request = (await import('supertest')).default;

const app = createApp();
const ORIGIN = 'http://localhost:5173';
const email = `teste_${Date.now()}@exemplo.com`;
const password = 'Forte@123';
const today = new Date().toISOString().slice(0, 10);

/** Minimal cookie-jar client that behaves like the SPA (CSRF header + Origin). */
function client() {
  const agent = request.agent(app);
  let csrf = '';
  const grab = (res) => {
    const c = (res.headers['set-cookie'] ?? []).find((s) => s.startsWith('ct_csrf='));
    if (c) csrf = c.split(';')[0].split('=')[1];
    return res;
  };
  const send = (method) => (url, body) =>
    agent[method](url).set('Origin', ORIGIN).set('X-CSRF-Token', csrf).send(body).then(grab);
  return {
    init: () => agent.get('/api/auth/csrf').then(grab),
    get: (url) => agent.get(url).then(grab),
    post: send('post'), put: send('put'), del: send('delete'),
    agent,
  };
}

before(() => migrate({ silent: true }));
after(async () => {
  await pool.query('DELETE FROM users WHERE email LIKE $1', ['teste_%@exemplo.com']);
  await pool.end();
});

describe('autenticação', () => {
  const c = client();
  before(() => c.init());

  test('rejeita senhas diferentes no cadastro', async () => {
    const r = await c.post('/api/auth/register',
      { name: 'Teste', email, password, confirmPassword: 'Outra@123', birthDate: '1995-05-10' });
    assert.equal(r.status, 400);
    assert.match(r.body.error, /não coincidem/);
  });

  test('rejeita senha fraca', async () => {
    const r = await c.post('/api/auth/register',
      { name: 'Teste', email, password: 'fraca', confirmPassword: 'fraca', birthDate: '1995-05-10' });
    assert.equal(r.status, 400);
  });

  test('bloqueia POST sem token CSRF', async () => {
    const r = await request(app).post('/api/auth/login').set('Origin', ORIGIN).send({ email, password });
    assert.equal(r.status, 403);
  });

  test('bloqueia origem desconhecida', async () => {
    const r = await c.agent.post('/api/auth/login').set('Origin', 'https://evil.example').send({ email, password });
    assert.equal(r.status, 403);
  });

  test('cadastra, define cookies httpOnly e retorna perfil sem hash', async () => {
    const r = await c.post('/api/auth/register',
      { name: 'Teste Alemão', email, password, confirmPassword: password, birthDate: '1995-05-10' });
    assert.equal(r.status, 201);
    assert.equal(r.body.user.email, email);
    assert.equal(r.body.user.password_hash, undefined);
    const cookies = r.headers['set-cookie'].join(';');
    assert.match(cookies, /ct_at=.*HttpOnly/);
    assert.match(cookies, /SameSite=Strict/);
  });

  test('e-mail duplicado retorna 409', async () => {
    const r = await c.post('/api/auth/register',
      { name: 'Outro', email, password, confirmPassword: password, birthDate: '1995-05-10' });
    assert.equal(r.status, 409);
  });

  test('rotas protegidas exigem login', async () => {
    assert.equal((await request(app).get('/api/workouts')).status, 401);
  });

  test('refresh rotaciona e reuso do token antigo derruba a sessão', async () => {
    const old = c.agent.jar.getCookie('ct_rt', { path: '/api/auth', domain: '127.0.0.1', secure: false, script: false });
    const r1 = await c.post('/api/auth/refresh');
    assert.equal(r1.status, 200);
    const replay = await request(app).post('/api/auth/refresh')
      .set('Origin', ORIGIN).set('Cookie', [`ct_rt=${old.value}`, 'ct_csrf=x']).set('X-CSRF-Token', 'x');
    assert.equal(replay.status, 401);
    const r2 = await c.post('/api/auth/refresh');
    assert.equal(r2.status, 401, 'família revogada após reuso');
    const login = await c.post('/api/auth/login', { email, password });
    assert.equal(login.status, 200);
  });

  test('login com senha errada é genérico e bloqueia após 5 tentativas', async () => {
    const other = client();
    await other.init();
    const lockedEmail = `teste_lock_${Date.now()}@exemplo.com`;
    await other.post('/api/auth/register',
      { name: 'Lock', email: lockedEmail, password, confirmPassword: password, birthDate: '1990-01-01' });
    for (let i = 0; i < 5; i += 1) {
      const r = await other.post('/api/auth/login', { email: lockedEmail, password: 'Errada@123' });
      assert.equal(r.body.error, 'E-mail ou senha inválidos.');
    }
    const r = await other.post('/api/auth/login', { email: lockedEmail, password });
    assert.equal(r.status, 423);
  });
});

describe('domínio', () => {
  const c = client();
  const other = client();
  let workoutId;

  before(async () => {
    await c.init();
    await c.post('/api/auth/login', { email, password });
    await c.put('/api/users/me', { name: 'Teste Alemão', birthDate: '1995-05-10', sex: 'M', weightKg: 80, heightCm: 180,
      activityLevel: 'moderado', goal: 'manter' });
    await other.init();
    await other.post('/api/auth/register', { name: 'Intruso', email: `teste_other_${Date.now()}@exemplo.com`,
      password, confirmPassword: password, birthDate: '1990-01-01' });
  });

  test('cria treino de musculação com exercícios e calorias estimadas', async () => {
    const r = await c.post('/api/workouts', {
      activity: 'musculacao', title: 'Peito e tríceps', date: today, durationMin: 60, intensity: 'moderada',
      exercises: [{ name: 'Supino reto', sets: 4, reps: 10, weightKg: 60 }],
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.calories, 400);
    assert.equal(r.body.exercises.length, 1);
    workoutId = r.body.id;
  });

  test('edita e lista treinos com busca', async () => {
    const r = await c.put(`/api/workouts/${workoutId}`, {
      activity: 'musculacao', title: 'Peito pesado', date: today, durationMin: 75, intensity: 'intensa', exercises: [],
    });
    assert.equal(r.status, 200);
    assert.equal(r.body.title, 'Peito pesado');
    const list = await c.get('/api/workouts?q=pesado');
    assert.equal(list.body.total, 1);
  });

  test('outro usuário não acessa o treino (isolamento)', async () => {
    assert.equal((await other.get(`/api/workouts/${workoutId}`)).status, 404);
    assert.equal((await other.del(`/api/workouts/${workoutId}`)).status, 404);
  });

  test('upload: aceita PNG real, rejeita arquivo disfarçado', async () => {
    const png = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4b10000000049454e44ae426082', 'hex');
    const csrf = c.agent.jar.getCookie('ct_csrf', { path: '/', domain: '127.0.0.1', secure: false, script: true }).value;
    const ok = await c.agent.post('/api/photos').set('Origin', ORIGIN).set('X-CSRF-Token', csrf)
      .field('workoutId', workoutId).field('caption', 'shape').attach('photo', png, { filename: 'a.png', contentType: 'image/png' });
    assert.equal(ok.status, 201);
    const file = await c.get(ok.body.url);
    assert.equal(file.status, 200);
    assert.equal(file.headers['content-type'], 'image/png');
    assert.equal((await other.get(ok.body.url)).status, 404);
    const fake = await c.agent.post('/api/photos').set('Origin', ORIGIN).set('X-CSRF-Token', csrf)
      .attach('photo', Buffer.from('<script>alert(1)</script>'), { filename: 'x.png', contentType: 'image/png' });
    assert.equal(fake.status, 400);
    assert.equal((await c.del(`/api/photos/${ok.body.id}`)).status, 204);
  });

  test('refeição calcula kcal pelos macros, dia do lixo no calendário e dashboard', async () => {
    const meal = await c.post('/api/meals', {
      date: today, mealType: 'almoco', description: 'Arroz, feijão e frango', proteinG: 40, carbsG: 60, fatG: 10, isCheat: false,
    });
    assert.equal(meal.status, 201);
    assert.equal(meal.body.calories, 490);
    assert.equal((await c.put('/api/calendar/marks', { date: today, kind: 'lixo', note: 'Pizza!' })).status, 200);
    const [y, m] = today.split('-').map(Number);
    const cal = await c.get(`/api/calendar?year=${y}&month=${m}`);
    assert.equal(cal.body.days[today].marks.lixo.note, 'Pizza!');
    assert.equal(cal.body.days[today].consumed, 490);

    const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
    await c.post('/api/schedules', { weekday, activity: 'musculacao', title: 'Treino A' });
    await c.post('/api/schedules', { weekday, activity: 'corrida', title: 'Corrida leve' });
    const d = await c.get(`/api/stats/dashboard?date=${today}`);
    assert.equal(d.status, 200);
    assert.equal(d.body.today.isCheatDay, true);
    assert.equal(d.body.today.consumed, 490);
    assert.equal(d.body.today.schedule.length, 2);
    assert.deepEqual(d.body.today.schedule.map((s) => s.done).sort(), [false, true]);
    assert.equal(d.body.streak, 1);
    const age = ageOn('1995-05-10');
    assert.equal(d.body.user.energy.bmr, 10 * 80 + 6.25 * 180 - 5 * age + 5);
  });

  test('busca de alimentos ignora acentos', async () => {
    const r = await c.get('/api/foods?q=feijao');
    assert.ok(r.body.items.length >= 2);
  });

  test('erros de validação não vazam detalhes internos', async () => {
    const r = await c.get('/api/workouts/nao-e-uuid');
    assert.equal(r.status, 400);
    assert.equal(r.body.error, 'ID inválido.');
  });
});
