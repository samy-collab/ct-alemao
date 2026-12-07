import { CalendarDays, Camera, ChevronLeft, ChevronRight, Dumbbell, Flame, Plus, Route, Search, Timer } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { workoutsApi } from '../api/services.js';
import { ActivityIcon, EmptyState, Field, PageHead } from '../components/ui.jsx';
import { useActivities } from '../context/ActivitiesContext.jsx';
import { useAsync, useDebounced } from '../hooks/useAsync.js';
import { activityUi, INTENSITY_LABEL } from '../utils/activities.js';
import { relativeDay } from '../utils/date.js';
import { FEELINGS, fmtDuration, nf } from '../utils/format.js';

export default function WorkoutsPage() {
  const navigate = useNavigate();
  const { list: activities } = useActivities();
  const [filters, setFilters] = useState({ activity: '', q: '', from: '', to: '', page: 1 });
  const q = useDebounced(filters.q);
  const { data, loading, error } = useAsync(
    () => workoutsApi.list({ ...filters, q, limit: 12 }),
    [filters.activity, filters.from, filters.to, filters.page, q],
  );
  const set = (patch) => setFilters((f) => ({ ...f, page: 1, ...patch }));

  return (
    <>
      <PageHead title="Meus treinos" subtitle="Histórico completo de tudo que você já fez no CT."
        actions={<Link to="/treinos/novo" className="btn btn-primary"><Plus size={18} /> Novo treino</Link>} />

      <div className="card stack" style={{ marginBottom: 20 }}>
        <div className="form-grid-3">
          <Field icon={Search} placeholder="Buscar por título ou anotação…" value={filters.q}
            onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value, page: 1 }))} />
          <Field type="date" value={filters.from} onChange={(e) => set({ from: e.target.value })} aria-label="De" />
          <Field type="date" value={filters.to} onChange={(e) => set({ to: e.target.value })} aria-label="Até" />
        </div>
        <div className="chips">
          <button className={`chip ${!filters.activity ? 'active' : ''}`} onClick={() => set({ activity: '' })}>Todos</button>
          {activities.map((a) => {
            const { icon: Icon } = activityUi(a.key);
            return (
              <button key={a.key} className={`chip ${filters.activity === a.key ? 'active' : ''}`} onClick={() => set({ activity: a.key })}>
                <Icon size={14} /> {a.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && <div className="alert alert-error">{error.message}</div>}
      {loading && !data ? (
        <div className="grid grid-auto">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton" style={{ height: 170 }} />)}</div>
      ) : data?.items.length === 0 ? (
        <div className="card">
          <EmptyState icon={Dumbbell} title="Nenhum treino encontrado"
            text="Registre seu primeiro treino ou ajuste os filtros de busca."
            action={<Link to="/treinos/novo" className="btn btn-primary btn-sm"><Plus size={16} /> Registrar treino</Link>} />
        </div>
      ) : (
        <>
          <div className="grid grid-auto" style={{ opacity: loading ? 0.6 : 1, transition: '.2s' }}>
            {data.items.map((w) => (
              <article key={w.id} className="card card-hover workout-card" style={{ '--c': activityUi(w.activity).color }}
                onClick={() => navigate(`/treinos/${w.id}`)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate(`/treinos/${w.id}`)}>
                <div className="row">
                  <ActivityIcon activity={w.activity} />
                  <div className="grow">
                    <b style={{ display: 'block', fontSize: 15.5 }}>{w.title}</b>
                    <span className="small muted">{w.activityLabel} · {INTENSITY_LABEL[w.intensity]}</span>
                  </div>
                  {w.feeling && <span style={{ fontSize: 20 }} title="Sensação">{FEELINGS[w.feeling - 1]}</span>}
                </div>
                <div className="meta">
                  <span><CalendarDays size={14} /> {relativeDay(w.date)}{w.startTime ? ` · ${w.startTime}` : ''}</span>
                  <span><Timer size={14} /> {fmtDuration(w.durationMin)}</span>
                  {w.distanceKm ? <span><Route size={14} /> {nf(w.distanceKm, 2)} km</span> : null}
                </div>
                <div className="row between">
                  <span className="badge badge-gold"><Flame size={12} /> {nf(w.calories)} kcal</span>
                  <div className="row small muted" style={{ gap: 12 }}>
                    {w.exerciseCount > 0 && <span><Dumbbell size={13} /> {w.exerciseCount}</span>}
                    {w.photoCount > 0 && <span><Camera size={13} /> {w.photoCount}</span>}
                  </div>
                </div>
              </article>
            ))}
          </div>
          {data.pages > 1 && (
            <div className="pager">
              <button className="icon-btn" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))} aria-label="Anterior"><ChevronLeft size={18} /></button>
              <span className="small text-2">Página {data.page} de {data.pages} · {data.total} treinos</span>
              <button className="icon-btn" disabled={filters.page >= data.pages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))} aria-label="Próxima"><ChevronRight size={18} /></button>
            </div>
          )}
        </>
      )}
    </>
  );
}
