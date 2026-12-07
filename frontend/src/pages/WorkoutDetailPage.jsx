import { ArrowLeft, CalendarDays, Camera, Dumbbell, Flame, Gauge, HeartPulse, ImagePlus, Pencil, Route, Timer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { workoutsApi } from '../api/services.js';
import { PhotoGrid, PhotoUploadModal } from '../components/Photos.jsx';
import { ActivityIcon, ConfirmDialog, EmptyState, Spinner } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { notifyTodayChanged } from '../hooks/useTodaySchedule.js';
import { INTENSITY_LABEL, activityUi } from '../utils/activities.js';
import { fmtLong } from '../utils/date.js';
import { FEELINGS, fmtDuration, nf } from '../utils/format.js';

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="card" style={{ padding: 16 }}>
      <div className="row small muted"><Icon size={15} /> {label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, marginTop: 6 }}>{value}</div>
    </div>
  );
}

export default function WorkoutDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: w, loading, error, setData } = useAsync(() => workoutsApi.get(id), [id]);
  const [confirm, setConfirm] = useState(false);
  const [upload, setUpload] = useState(false);

  if (loading && !w) return <div className="center" style={{ height: 300 }}><Spinner size={28} /></div>;
  if (error) return <div className="alert alert-error">{error.message}</div>;

  const pace = w.distanceKm > 0 ? w.durationMin / w.distanceKm : null;
  const volume = w.exercises.reduce((s, e) => s + (e.sets ?? 0) * (e.reps ?? 0) * (e.weightKg ?? 0), 0);

  return (
    <div className="stack" style={{ gap: 20 }}>
      <div className="row between" style={{ flexWrap: 'wrap' }}>
        <Link to="/treinos" className="btn btn-ghost"><ArrowLeft size={17} /> Treinos</Link>
        <div className="row">
          <Link to={`/treinos/${id}/editar`} className="btn"><Pencil size={16} /> Editar</Link>
          <button className="btn btn-danger" onClick={() => setConfirm(true)}><Trash2 size={16} /> Excluir</button>
        </div>
      </div>

      <div className="card" style={{ padding: 26, background: `radial-gradient(500px 200px at 0% 0%, ${activityUi(w.activity).color}22, transparent 70%), var(--surface)` }}>
        <div className="row" style={{ gap: 18, flexWrap: 'wrap' }}>
          <ActivityIcon activity={w.activity} />
          <div className="grow">
            <div className="row-wrap"><span className="badge">{w.activityLabel}</span><span className="badge badge-gold">{INTENSITY_LABEL[w.intensity]}</span>
              {w.feeling && <span style={{ fontSize: 20 }}>{FEELINGS[w.feeling - 1]}</span>}</div>
            <h1 style={{ fontSize: 28, fontWeight: 850, marginTop: 8 }}>{w.title}</h1>
            <p className="text-2 row" style={{ marginTop: 6 }}>
              <CalendarDays size={15} /> {fmtLong(w.date)}{w.startTime ? ` · ${w.startTime}` : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-4">
        <Metric icon={Flame} label={w.caloriesManual ? 'Calorias (informadas)' : 'Calorias (estimadas)'} value={`${nf(w.calories)} kcal`} />
        <Metric icon={Timer} label="Duração" value={fmtDuration(w.durationMin)} />
        {w.distanceKm ? <Metric icon={Route} label="Distância" value={`${nf(w.distanceKm, 2)} km`} /> : <Metric icon={Dumbbell} label="Exercícios" value={w.exercises.length} />}
        {pace ? <Metric icon={Gauge} label="Pace" value={`${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, '0')} /km`} />
          : w.avgHeartRate ? <Metric icon={HeartPulse} label="FC média" value={`${w.avgHeartRate} bpm`} />
            : <Metric icon={Dumbbell} label="Volume total" value={`${nf(volume)} kg`} />}
      </div>

      <div className="grid grid-3" style={{ alignItems: 'start' }}>
        <div className="card span-2">
          <div className="card-title"><h3><Dumbbell size={18} /> Exercícios</h3>{volume > 0 && <span className="badge badge-gold">Volume {nf(volume)} kg</span>}</div>
          {w.exercises.length === 0 ? <p className="muted small">Nenhum exercício detalhado neste treino.</p> : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead><tr><th>#</th><th>Exercício</th><th>Séries</th><th>Reps</th><th>Carga</th></tr></thead>
                <tbody>{w.exercises.map((e, i) => (
                  <tr key={i}><td className="muted">{i + 1}</td><td className="bold">{e.name}</td><td>{e.sets ?? '—'}</td><td>{e.reps ?? '—'}</td>
                    <td>{e.weightKg != null ? `${nf(e.weightKg, 1)} kg` : '—'}</td></tr>
                ))}</tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-title"><h3>Anotações</h3></div>
          <p className="text-2" style={{ whiteSpace: 'pre-wrap' }}>{w.notes || <span className="muted">Sem anotações.</span>}</p>
          {w.avgHeartRate && pace ? <p className="small muted" style={{ marginTop: 12 }}><HeartPulse size={14} /> FC média {w.avgHeartRate} bpm</p> : null}
        </div>
      </div>

      <div className="card">
        <div className="card-title"><h3><Camera size={18} /> Fotos do treino</h3>
          <button className="btn btn-sm btn-primary" onClick={() => setUpload(true)}><ImagePlus size={16} /> Adicionar foto</button></div>
        {w.photos.length === 0
          ? <EmptyState icon={Camera} title="Sem fotos ainda" text="Registre o pump, o percurso ou o placar do jogo!" />
          : <PhotoGrid photos={w.photos} onChange={(photos) => setData({ ...w, photos })} />}
      </div>

      {upload && <PhotoUploadModal workoutId={id} onClose={() => setUpload(false)}
        onUploaded={(p) => setData({ ...w, photos: [{ ...p, workoutTitle: w.title }, ...w.photos] })} />}
      {confirm && <ConfirmDialog title="Excluir treino" confirmLabel="Excluir treino"
        message="O treino e seus exercícios serão removidos. As fotos continuam na sua galeria." onClose={() => setConfirm(false)}
        onConfirm={async () => { await workoutsApi.remove(id); notifyTodayChanged(); toast.success('Treino excluído.'); navigate('/treinos'); }} />}
    </div>
  );
}
