import { Droplets, Dumbbell, Flame, Gauge, Scale, Zap } from 'lucide-react';
import { useState } from 'react';
import { statsApi, workoutsApi } from '../api/services.js';
import { Field, PageHead, Select } from '../components/ui.jsx';
import { useActivities } from '../context/ActivitiesContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync, useDebounced } from '../hooks/useAsync.js';
import { INTENSITY_LABEL } from '../utils/activities.js';
import { nf } from '../utils/format.js';

const ACTIVITY_LEVELS = [
  { value: 'sedentario', label: 'Sedentário (pouco ou nenhum exercício)' },
  { value: 'leve', label: 'Leve (1–3x por semana)' },
  { value: 'moderado', label: 'Moderado (3–5x por semana)' },
  { value: 'intenso', label: 'Intenso (6–7x por semana)' },
  { value: 'atleta', label: 'Atleta (2x por dia)' },
];
const GOALS = [{ value: 'perder', label: 'Perder gordura (−500 kcal)' }, { value: 'manter', label: 'Manter peso' }, { value: 'ganhar', label: 'Ganhar massa (+300 kcal)' }];

function Calc({ icon: Icon, title, children }) {
  return <div className="card stack"><div className="card-title" style={{ margin: 0 }}><h3><Icon size={18} /> {title}</h3></div>{children}</div>;
}

function EnergyCalc({ user }) {
  const [f, setF] = useState({
    weightKg: user?.weightKg ?? 75, heightCm: user?.heightCm ?? 175, age: user?.age ?? 30, sex: user?.sex ?? 'M',
    activityLevel: user?.activityLevel ?? 'moderado', goal: user?.goal ?? 'manter',
  });
  const params = useDebounced(f, 350);
  const { data, error } = useAsync(() => statsApi.energy(params), [JSON.stringify(params)]);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <Calc icon={Zap} title="Metabolismo, gasto diário e macros">
      <div className="form-grid">
        <Field label="Peso (kg)" type="number" value={f.weightKg} onChange={set('weightKg')} />
        <Field label="Altura (cm)" type="number" value={f.heightCm} onChange={set('heightCm')} />
        <Field label="Idade" type="number" value={f.age} onChange={set('age')} />
        <Select label="Sexo" value={f.sex} onChange={set('sex')} options={[{ value: 'M', label: 'Masculino' }, { value: 'F', label: 'Feminino' }]} />
        <Select className="full" label="Nível de atividade" value={f.activityLevel} onChange={set('activityLevel')} options={ACTIVITY_LEVELS} />
        <Select className="full" label="Objetivo" value={f.goal} onChange={set('goal')} options={GOALS} />
      </div>
      {error ? <div className="alert alert-error small">{error.message}</div> : data && (
        <div className="grid grid-3" style={{ gap: 10 }}>
          <div className="calc-out"><span className="tiny muted">TMB (basal)</span><span className="big">{nf(data.bmr)}</span><span className="tiny muted">kcal/dia</span></div>
          <div className="calc-out"><span className="tiny muted">Gasto total (TDEE)</span><span className="big">{nf(data.tdee)}</span><span className="tiny muted">kcal/dia</span></div>
          <div className="calc-out" style={{ borderColor: 'rgba(255,138,0,.5)' }}><span className="tiny muted">Meta</span><span className="big gradient-text">{nf(data.target)}</span><span className="tiny muted">kcal/dia</span></div>
          <div className="calc-out"><span className="tiny muted">Proteínas</span><b>{data.macros.protein_g} g</b></div>
          <div className="calc-out"><span className="tiny muted">Carboidratos</span><b>{data.macros.carbs_g} g</b></div>
          <div className="calc-out"><span className="tiny muted">Gorduras</span><b>{data.macros.fat_g} g</b></div>
        </div>
      )}
      <p className="tiny muted">Fórmula de Mifflin-St Jeor. Valores estimados — para orientação individual, consulte um nutricionista.</p>
    </Calc>
  );
}

function BmiCalc({ user }) {
  const [w, setW] = useState(user?.weightKg ?? 75);
  const [h, setH] = useState(user?.heightCm ?? 175);
  const bmi = w > 0 && h > 0 ? w / ((h / 100) ** 2) : 0;
  const cls = bmi < 18.5 ? ['Abaixo do peso', '#3b82f6'] : bmi < 25 ? ['Peso normal', '#22c55e'] : bmi < 30 ? ['Sobrepeso', '#ffcf33'] : ['Obesidade', '#e5121b'];
  const minW = 18.5 * (h / 100) ** 2;
  const maxW = 24.9 * (h / 100) ** 2;
  return (
    <Calc icon={Scale} title="IMC — Índice de Massa Corporal">
      <div className="form-grid">
        <Field label="Peso (kg)" type="number" value={w} onChange={(e) => setW(Number(e.target.value))} />
        <Field label="Altura (cm)" type="number" value={h} onChange={(e) => setH(Number(e.target.value))} />
      </div>
      <div className="calc-out"><span className="big" style={{ color: cls[1] }}>{nf(bmi, 1)}</span><b>{cls[0]}</b>
        <span className="tiny muted">Faixa saudável para sua altura: {nf(minW, 1)} – {nf(maxW, 1)} kg</span></div>
    </Calc>
  );
}

function OneRmCalc() {
  const [w, setW] = useState(80);
  const [r, setR] = useState(8);
  const epley = r > 0 ? w * (1 + r / 30) : 0;
  const brzycki = r > 0 && r < 37 ? w * (36 / (37 - r)) : 0;
  const orm = r === 1 ? w : (epley + brzycki) / 2;
  return (
    <Calc icon={Dumbbell} title="Carga máxima (1RM)">
      <div className="form-grid">
        <Field label="Carga levantada (kg)" type="number" value={w} onChange={(e) => setW(Number(e.target.value))} />
        <Field label="Repetições" type="number" min={1} max={30} value={r} onChange={(e) => setR(Number(e.target.value))} />
      </div>
      <div className="calc-out"><span className="tiny muted">1RM estimado (média Epley/Brzycki)</span><span className="big">{nf(orm, 1)} kg</span></div>
      <div className="row-wrap">{[95, 90, 85, 80, 75, 70, 65].map((p) => <span key={p} className="badge">{p}% = {nf(orm * p / 100, 1)} kg</span>)}</div>
    </Calc>
  );
}

function PaceCalc() {
  const [km, setKm] = useState(5);
  const [min, setMin] = useState(30);
  const pace = km > 0 ? min / km : 0;
  const fmt = (p) => `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, '0')}`;
  return (
    <Calc icon={Gauge} title="Pace de corrida">
      <div className="form-grid">
        <Field label="Distância (km)" type="number" step="0.1" value={km} onChange={(e) => setKm(Number(e.target.value))} />
        <Field label="Tempo (min)" type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} />
      </div>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <div className="calc-out"><span className="tiny muted">Pace</span><span className="big">{fmt(pace)}</span><span className="tiny muted">min/km</span></div>
        <div className="calc-out"><span className="tiny muted">Velocidade</span><span className="big">{nf(pace ? 60 / pace : 0, 1)}</span><span className="tiny muted">km/h</span></div>
      </div>
      <div className="row-wrap">{[[5, '5K'], [10, '10K'], [21.0975, 'Meia'], [42.195, 'Maratona']].map(([d, l]) => (
        <span key={l} className="badge">{l}: {Math.floor((pace * d) / 60)}h{String(Math.round((pace * d) % 60)).padStart(2, '0')}</span>
      ))}</div>
    </Calc>
  );
}

function BurnCalc() {
  const { list } = useActivities();
  const [f, setF] = useState({ activity: 'futebol', durationMin: 60, intensity: 'moderada' });
  const p = useDebounced(f, 300);
  const { data } = useAsync(() => workoutsApi.estimate(p), [JSON.stringify(p)]);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  return (
    <Calc icon={Flame} title="Gasto calórico por atividade">
      <div className="form-grid">
        <Select className="full" label="Atividade" value={f.activity} onChange={set('activity')} options={list.map((a) => ({ value: a.key, label: a.label }))} />
        <Field label="Duração (min)" type="number" value={f.durationMin} onChange={set('durationMin')} />
        <Select label="Intensidade" value={f.intensity} onChange={set('intensity')} options={Object.entries(INTENSITY_LABEL).map(([value, label]) => ({ value, label }))} />
      </div>
      {data && <div className="calc-out"><span className="big">{nf(data.calories)} kcal</span>
        <span className="tiny muted">MET {nf(data.met, 1)} × {nf(data.weightUsed)} kg × {nf(f.durationMin / 60, 2)} h{data.usingDefaultWeight ? ' (peso padrão)' : ''}</span></div>}
    </Calc>
  );
}

function WaterCalc({ user }) {
  const [w, setW] = useState(user?.weightKg ?? 75);
  const [train, setTrain] = useState(60);
  const ml = w * 35 + (train / 30) * 350;
  return (
    <Calc icon={Droplets} title="Hidratação diária">
      <div className="form-grid">
        <Field label="Peso (kg)" type="number" value={w} onChange={(e) => setW(Number(e.target.value))} />
        <Field label="Minutos de treino" type="number" value={train} onChange={(e) => setTrain(Number(e.target.value))} />
      </div>
      <div className="calc-out"><span className="big" style={{ color: '#60a5fa' }}>{nf(ml / 1000, 1)} L</span>
        <span className="tiny muted">≈ {Math.ceil(ml / 250)} copos de 250 ml (35 ml/kg + 350 ml a cada 30 min de treino)</span></div>
    </Calc>
  );
}

export default function CalculatorsPage() {
  const { user } = useAuth();
  return (
    <>
      <PageHead title="Calculadoras" subtitle="Ferramentas para planejar treino e dieta. Os campos já vêm com os dados do seu perfil." />
      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <EnergyCalc user={user} />
        <div className="stack" style={{ gap: 18 }}><BmiCalc user={user} /><BurnCalc /></div>
        <OneRmCalc />
        <PaceCalc />
        <WaterCalc user={user} />
      </div>
    </>
  );
}
