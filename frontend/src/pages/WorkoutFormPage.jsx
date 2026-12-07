import { ArrowLeft, Dumbbell, Flame, HeartPulse, Info, Plus, Route, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { workoutsApi } from '../api/services.js';
import { Button, Field, PageHead, Spinner, Textarea } from '../components/ui.jsx';
import { useActivities } from '../context/ActivitiesContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounced } from '../hooks/useAsync.js';
import { notifyTodayChanged } from '../hooks/useTodaySchedule.js';
import { activityUi, INTENSITY_LABEL, STRENGTH_ACTIVITIES } from '../utils/activities.js';
import { todayIso } from '../utils/date.js';
import { FEELINGS, nf } from '../utils/format.js';

const EMPTY_EX = { name: '', sets: '', reps: '', weightKg: '' };

const blank = (params) => ({
  activity: params.get('atividade') ?? 'musculacao',
  title: params.get('titulo') ?? '',
  date: params.get('data') ?? todayIso(),
  startTime: '', durationMin: 60, intensity: 'moderada', distanceKm: '', calories: '',
  avgHeartRate: '', feeling: null, notes: '', exercises: [],
});

const fromApi = (w) => ({
  activity: w.activity, title: w.title, date: w.date, startTime: w.startTime ?? '', durationMin: w.durationMin,
  intensity: w.intensity, distanceKm: w.distanceKm ?? '', calories: w.caloriesManual ? w.calories : '', avgHeartRate: w.avgHeartRate ?? '',
  feeling: w.feeling, notes: w.notes ?? '',
  exercises: w.exercises.map((e) => ({ name: e.name, sets: e.sets ?? '', reps: e.reps ?? '', weightKg: e.weightKg ?? '' })),
});

export default function WorkoutFormPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { list: activities, byKey } = useActivities();
  const [form, setForm] = useState(() => blank(params));
  const [manualKcal, setManualKcal] = useState(false);
  const [loading, setLoading] = useState(!!id);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const [estimate, setEstimate] = useState(null);

  useEffect(() => {
    if (!id) return;
    workoutsApi.get(id).then((w) => { setForm(fromApi(w)); setManualKcal(w.caloriesManual); })
      .catch((e) => { toast.error(e.message); navigate('/treinos'); })
      .finally(() => setLoading(false));
  }, [id, navigate, toast]);

  const estimateKey = useDebounced(`${form.activity}|${form.durationMin}|${form.intensity}|${form.distanceKm}`, 300);
  useEffect(() => {
    const [activity, durationMin, intensity, distanceKm] = estimateKey.split('|');
    if (!(Number(durationMin) > 0)) return;
    workoutsApi.estimate({ activity, durationMin, intensity, distanceKm }).then(setEstimate).catch(() => setEstimate(null));
  }, [estimateKey]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));
  const setEx = (i, k, v) => setForm((f) => ({ ...f, exercises: f.exercises.map((x, j) => (j === i ? { ...x, [k]: v } : x)) }));
  const hasDistance = byKey?.[form.activity]?.distance;
  const showExercises = STRENGTH_ACTIVITIES.has(form.activity) || form.exercises.length > 0;
  const volume = form.exercises.reduce((s, e) => s + (Number(e.sets) || 0) * (Number(e.reps) || 0) * (Number(e.weightKg) || 0), 0);
  const pace = hasDistance && Number(form.distanceKm) > 0 ? form.durationMin / Number(form.distanceKm) : null;

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (form.title.trim().length < 2) errs.title = 'Dê um título ao treino.';
    if (!(Number(form.durationMin) >= 1)) errs.durationMin = 'Informe a duração.';
    if (form.exercises.some((x) => !x.name.trim())) errs.exercises = 'Preencha o nome de todos os exercícios ou remova-os.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const payload = { ...form, calories: manualKcal ? form.calories : '' };
      const saved = id ? await workoutsApi.update(id, payload) : await workoutsApi.create(payload);
      notifyTodayChanged();
      toast.success(id ? 'Treino atualizado!' : `Treino registrado! ${nf(saved.calories)} kcal queimadas 🔥`);
      navigate(`/treinos/${saved.id}`);
    } catch (ex) {
      toast.error(ex.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="center" style={{ height: 300 }}><Spinner size={28} /></div>;

  return (
    <form onSubmit={submit} noValidate>
      <PageHead title={id ? 'Editar treino' : 'Registrar treino'} subtitle="Escolha a modalidade e preencha os detalhes."
        actions={<>
          <Link to={id ? `/treinos/${id}` : '/treinos'} className="btn btn-ghost"><ArrowLeft size={17} /> Voltar</Link>
          <Button variant="primary" loading={busy} type="submit"><Save size={17} /> Salvar treino</Button>
        </>} />

      <div className="grid grid-3" style={{ alignItems: 'start' }}>
        <div className="stack span-2" style={{ gap: 18 }}>
          <div className="card">
            <div className="card-title"><h3>Modalidade</h3></div>
            <div className="act-grid">
              {activities.map((a) => {
                const { icon: Icon, color } = activityUi(a.key);
                return (
                  <button type="button" key={a.key} style={{ '--c': color }} onClick={() => set('activity')(a.key)}
                    className={`act-tile ${form.activity === a.key ? 'active' : ''}`} aria-pressed={form.activity === a.key}>
                    <Icon size={22} color={color} /> {a.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card-title"><h3>Detalhes</h3></div>
            <div className="form-grid">
              <Field className="full" label="Título" placeholder="Ex.: Treino A – Peito e tríceps" maxLength={100}
                value={form.title} onChange={set('title')} error={errors.title} />
              <Field label="Data" type="date" value={form.date} onChange={set('date')} />
              <Field label="Horário de início" type="time" value={form.startTime} onChange={set('startTime')} />
              <Field label="Duração (min)" type="number" min={1} max={1440} value={form.durationMin}
                onChange={set('durationMin')} error={errors.durationMin} />
              <div className="field">
                <label>Intensidade</label>
                <div className="segmented">
                  {Object.entries(INTENSITY_LABEL).map(([k, l]) => (
                    <button type="button" key={k} className={form.intensity === k ? 'active' : ''} onClick={() => set('intensity')(k)}>{l}</button>
                  ))}
                </div>
              </div>
              {hasDistance && (
                <Field label="Distância (km)" icon={Route} type="number" step="0.01" min={0} value={form.distanceKm}
                  onChange={set('distanceKm')} hint={pace ? `Pace: ${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, '0')} min/km` : undefined} />
              )}
              <Field label="Frequência cardíaca média (bpm)" icon={HeartPulse} type="number" min={30} max={250}
                value={form.avgHeartRate} onChange={set('avgHeartRate')} />
              <div className="field full">
                <label>Como você se sentiu?</label>
                <div className="feel">
                  {FEELINGS.map((f, i) => (
                    <button type="button" key={f} className={form.feeling === i + 1 ? 'active' : ''}
                      onClick={() => set('feeling')(form.feeling === i + 1 ? null : i + 1)} aria-label={`Sensação ${i + 1}`}>{f}</button>
                  ))}
                </div>
              </div>
              <Textarea className="full" label="Anotações" placeholder="Como foi o treino? Cargas, sensações, recordes…"
                maxLength={2000} value={form.notes} onChange={set('notes')} />
            </div>
          </div>

          {showExercises ? (
            <div className="card">
              <div className="card-title">
                <h3><Dumbbell size={18} /> Exercícios</h3>
                {volume > 0 && <span className="badge badge-gold">Volume: {nf(volume)} kg</span>}
              </div>
              <div className="stack" style={{ gap: 10 }}>
                {form.exercises.length > 0 && (
                  <div className="ex-row tiny muted hide-mobile" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em' }}>
                    <span>Exercício</span><span>Séries</span><span>Reps</span><span>Carga (kg)</span><span />
                  </div>
                )}
                {form.exercises.map((x, i) => (
                  <div key={i} className="ex-row">
                    <input className="input" placeholder="Ex.: Supino reto" maxLength={80} value={x.name} onChange={(e) => setEx(i, 'name', e.target.value)} />
                    <input className="input" type="number" min={0} placeholder="4" value={x.sets} onChange={(e) => setEx(i, 'sets', e.target.value)} aria-label="Séries" />
                    <input className="input" type="number" min={0} placeholder="10" value={x.reps} onChange={(e) => setEx(i, 'reps', e.target.value)} aria-label="Repetições" />
                    <input className="input" type="number" min={0} step="0.5" placeholder="40" value={x.weightKg} onChange={(e) => setEx(i, 'weightKg', e.target.value)} aria-label="Carga" />
                    <button type="button" className="icon-btn danger" aria-label="Remover exercício"
                      onClick={() => setForm((f) => ({ ...f, exercises: f.exercises.filter((_, j) => j !== i) }))}><Trash2 size={16} /></button>
                  </div>
                ))}
                {errors.exercises && <span className="field-error">{errors.exercises}</span>}
                <button type="button" className="btn btn-sm" style={{ alignSelf: 'flex-start' }}
                  onClick={() => setForm((f) => ({ ...f, exercises: [...f.exercises, { ...EMPTY_EX }] }))}><Plus size={16} /> Adicionar exercício</button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn btn-ghost" style={{ alignSelf: 'flex-start' }}
              onClick={() => setForm((f) => ({ ...f, exercises: [{ ...EMPTY_EX }] }))}><Plus size={16} /> Adicionar exercícios/etapas</button>
          )}
        </div>

        <div className="stack" style={{ gap: 18, position: 'sticky', top: 90 }}>
          <div className="card stack">
            <div className="card-title" style={{ margin: 0 }}><h3><Flame size={18} /> Calorias</h3></div>
            <div className="kcal-live">
              <Flame size={34} color="#ff8a00" />
              <div>
                <div className="big">{nf(manualKcal && form.calories !== '' ? Number(form.calories) : estimate?.calories)}<span className="small muted"> kcal</span></div>
                <div className="tiny muted">{manualKcal ? 'Valor informado manualmente' : `Estimativa · MET ${nf(estimate?.met, 1)} × ${nf(estimate?.weightUsed)} kg`}</div>
              </div>
            </div>
            {estimate?.usingDefaultWeight && !manualKcal && (
              <div className="alert alert-info tiny"><Info size={15} /> Usando 70 kg como padrão. Cadastre seu peso no perfil para mais precisão.</div>
            )}
            <label className="row small text-2" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={manualKcal} onChange={(e) => setManualKcal(e.target.checked)} />
              Informar manualmente (ex.: relógio/smartwatch)
            </label>
            {manualKcal && <Field type="number" min={0} max={20000} placeholder="kcal" value={form.calories} onChange={set('calories')} />}
          </div>
          <Button variant="primary" size="lg" block loading={busy} type="submit"><Save size={18} /> Salvar treino</Button>
        </div>
      </div>
    </form>
  );
}
