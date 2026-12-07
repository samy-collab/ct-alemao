import {
  BellRing, CalendarClock, CircleCheck, Droplets, Flame, Pizza, Plus, Scale, Trophy, TrendingUp, UtensilsCrossed, Zap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { statsApi } from '../api/services.js';
import { ActivityIcon, EmptyState, PageHead, Progress, Ring } from '../components/ui.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { fromIso, todayIso, WEEKDAYS_SHORT } from '../utils/date.js';
import { firstName, fmtDuration, greeting, nf } from '../utils/format.js';

function TodayAlert({ schedule, isCheatDay, isRestDay }) {
  const pending = schedule.filter((s) => !s.done);
  const allDone = schedule.length > 0 && pending.length === 0;
  if (!schedule.length && !isCheatDay && !isRestDay) {
    return (
      <div className="today-alert">
        <div className="row" style={{ gap: 16 }}>
          <div className="pulse"><CalendarClock size={22} /></div>
          <div className="grow">
            <h3 style={{ fontSize: 18 }}>Nenhum treino no cronograma de hoje</h3>
            <p className="text-2 small">Monte seu cronograma semanal e receba o alerta do dia aqui.</p>
          </div>
          <Link to="/cronograma" className="btn btn-sm">Montar cronograma</Link>
        </div>
      </div>
    );
  }
  return (
    <div className={`today-alert ${allDone ? 'done' : ''}`}>
      <div className="row" style={{ gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <div className="pulse">{allDone ? <CircleCheck size={24} /> : <BellRing size={22} />}</div>
        <div className="grow stack" style={{ gap: 12, minWidth: 240 }}>
          <div>
            <div className="row-wrap">
              <h3 style={{ fontSize: 19 }}>
                {allDone ? 'Missão cumprida! Treino de hoje concluído 🏆'
                  : pending.length ? `Alerta: você tem ${pending.length} treino${pending.length > 1 ? 's' : ''} hoje!`
                    : 'Hoje é um dia especial'}
              </h3>
              {isCheatDay && <span className="badge badge-red"><Pizza size={12} /> Dia do lixo</span>}
              {isRestDay && <span className="badge badge-blue">Descanso</span>}
            </div>
            <p className="text-2 small">
              {allDone ? 'Recupere bem: hidratação, proteína e sono.' : 'Registre o treino ao terminar para marcar como concluído.'}
            </p>
          </div>
          {schedule.length > 0 && (
            <div className="grid grid-auto" style={{ gap: 10 }}>
              {schedule.map((s) => (
                <div key={s.id} className={`sched-pill ${s.done ? 'done' : ''}`}>
                  <ActivityIcon activity={s.activity} size="sm" />
                  <div className="grow">
                    <div className="t small bold">{s.title}</div>
                    <div className="tiny muted">{s.time ?? 'Sem horário'}{s.durationMin ? ` · ${fmtDuration(s.durationMin)}` : ''}</div>
                  </div>
                  {s.done ? <CircleCheck size={18} color="#22c55e" />
                    : <Link className="btn btn-sm btn-primary" to={`/treinos/novo?atividade=${s.activity}&titulo=${encodeURIComponent(s.title)}`}>Registrar</Link>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, unit, accent, children }) {
  return (
    <div className="card stat" style={{ '--accent': accent }}>
      <div className="row between">
        <div className="stat-icon" style={{ background: `${accent}22`, color: accent }}><Icon size={20} /></div>
        {children}
      </div>
      <div><div className="stat-value">{value}<small>{unit}</small></div><div className="stat-label">{label}</div></div>
    </div>
  );
}

function WeekChart({ week }) {
  const max = Math.max(500, ...week.flatMap((d) => [d.burned, d.consumed]));
  const today = todayIso();
  return (
    <div className="card">
      <div className="card-title">
        <h3><TrendingUp size={18} /> Últimos 7 dias</h3>
        <div className="legend"><span><i style={{ background: '#ff5a1f' }} />Gasto em treino</span><span><i style={{ background: '#ffcf33' }} />Consumido</span></div>
      </div>
      <div className="bars">
        {week.map((d) => (
          <div key={d.date} className={`bar-col ${d.date === today ? 'today' : ''}`} title={`${nf(d.burned)} kcal gastas · ${nf(d.consumed)} kcal consumidas`}>
            <div className="bar-pair">
              <div className="bar burn" style={{ height: `${(d.burned / max) * 100}%` }} />
              <div className="bar eat" style={{ height: `${(d.consumed / max) * 100}%` }} />
            </div>
            <span className="lbl">{WEEKDAYS_SHORT[fromIso(d.date).getDay()]}</span>
            <span style={{ width: 6, height: 6, borderRadius: 9, background: d.trained ? '#22c55e' : '#2a2a31' }} />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data, loading, error } = useAsync(() => statsApi.dashboard(todayIso()), []);

  if (loading && !data) {
    return <div className="stack">{[120, 140, 260].map((h, i) => <div key={i} className="skeleton" style={{ height: h }} />)}</div>;
  }
  if (error) return <div className="alert alert-error">{error.message}</div>;

  const { user, today, week, streak, month, lifetime } = data;
  const e = user.energy;
  const target = e?.target ?? 2000;
  const monthMax = Math.max(1, ...month.byActivity.map((a) => a.sessions));

  return (
    <div className="stack" style={{ gap: 22 }}>
      <PageHead
        title={<>{greeting()}, <span className="gradient-text">{firstName(user.name)}</span>!</>}
        subtitle="Aqui está o resumo do seu dia no CT."
        actions={<>
          <Link to="/refeicoes" className="btn"><UtensilsCrossed size={17} /> Refeição</Link>
          <Link to="/treinos/novo" className="btn btn-primary"><Plus size={18} /> Novo treino</Link>
        </>} />

      {!user.profileComplete && (
        <div className="alert alert-warn">
          <Scale size={17} />
          <span>Complete <b>peso, altura e sexo</b> no seu perfil para calcularmos metabolismo, meta calórica e calorias com precisão.
            {' '}<Link to="/perfil" className="bold" style={{ color: 'var(--gold)' }}>Completar perfil →</Link></span>
        </div>
      )}

      <TodayAlert schedule={today.schedule} isCheatDay={today.isCheatDay} isRestDay={today.isRestDay} />

      <div className="grid grid-4">
        <Stat icon={Flame} label="Queimadas em treino hoje" value={nf(today.burned)} unit="kcal" accent="#ff5a1f" />
        <Stat icon={UtensilsCrossed} label={`Consumidas de ${nf(target)} kcal`} value={nf(today.consumed)} unit="kcal" accent="#ffcf33">
          {today.isCheatDay && <span className="badge badge-red"><Pizza size={12} /> Lixo</span>}
        </Stat>
        <Stat icon={Scale} label={today.balance === null ? 'Complete o perfil para ver o saldo' : today.balance < 0 ? 'Déficit calórico (TMB + treino)' : 'Superávit calórico (TMB + treino)'}
          value={today.balance === null ? '—' : `${today.balance > 0 ? '+' : ''}${nf(today.balance)}`} unit="kcal"
          accent={today.balance === null ? '#7c7c88' : today.balance < 0 ? '#22c55e' : '#3b82f6'} />
        <Stat icon={Trophy} label="Dias seguidos treinando" value={streak} unit={streak === 1 ? 'dia' : 'dias'} accent="#a855f7" />
      </div>

      <div className="grid grid-3">
        <div className="span-2"><WeekChart week={week} /></div>
        <div className="card">
          <div className="card-title"><h3><Zap size={18} /> Metas de hoje</h3></div>
          <div className="row" style={{ justifyContent: 'space-around', marginBottom: 18 }}>
            <Ring value={today.consumed} max={target} label={`${Math.round((today.consumed / target) * 100)}%`} sub="calorias" />
            <Ring value={today.water} max={e?.waterMl ?? 2500} color="#3b82f6" label={`${nf(today.water / 1000, 1)}L`} sub="água" />
          </div>
          <div className="stack" style={{ gap: 10 }}>
            {[
              { k: 'proteinG', t: 'protein_g', label: 'Proteínas', color: '#ef4444' },
              { k: 'carbsG', t: 'carbs_g', label: 'Carboidratos', color: '#ffcf33' },
              { k: 'fatG', t: 'fat_g', label: 'Gorduras', color: '#3b82f6' },
            ].map((m) => (
              <div key={m.k}>
                <div className="row between small"><span className="text-2">{m.label}</span>
                  <span><b>{nf(today.macros[m.k])}</b><span className="muted"> / {e ? nf(e.macros[m.t]) : '—'} g</span></span></div>
                <Progress value={today.macros[m.k]} max={e?.macros[m.t] ?? 0} color={m.color} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-3">
        <div className="card span-2">
          <div className="card-title"><h3><CalendarClock size={18} /> Treinos de hoje</h3>
            <Link to="/treinos" className="btn btn-sm btn-ghost">Ver todos</Link></div>
          {today.workouts.length === 0 ? (
            <EmptyState icon={Flame} title="Nenhum treino registrado hoje" text="Bora suar? Registre seu treino e acompanhe as calorias."
              action={<button className="btn btn-primary btn-sm" onClick={() => navigate('/treinos/novo')}><Plus size={16} /> Registrar treino</button>} />
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {today.workouts.map((w) => (
                <Link key={w.id} to={`/treinos/${w.id}`} className="sched-pill" style={{ padding: 14 }}>
                  <ActivityIcon activity={w.activity} />
                  <div className="grow"><b>{w.title}</b><div className="small muted">{fmtDuration(w.durationMin)}</div></div>
                  <span className="badge badge-gold"><Flame size={12} /> {nf(w.calories)} kcal</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-title"><h3><Trophy size={18} /> Este mês</h3></div>
          {month.byActivity.length === 0 ? <p className="muted small">Sem treinos neste mês ainda.</p> : (
            <div className="stack" style={{ gap: 12 }}>
              {month.byActivity.map((a) => (
                <div key={a.activity} className="row">
                  <ActivityIcon activity={a.activity} size="sm" />
                  <div className="grow">
                    <div className="row between small"><b>{a.label}</b><span className="muted">{a.sessions}x · {nf(a.calories)} kcal</span></div>
                    <Progress value={a.sessions} max={monthMax} />
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="divider" style={{ margin: '18px 0' }} />
          <div className="grid grid-3" style={{ gap: 8 }}>
            <div className="kpi-mini"><b>{lifetime.workouts}</b><span>treinos</span></div>
            <div className="kpi-mini"><b>{nf(lifetime.minutes / 60)}</b><span>horas</span></div>
            <div className="kpi-mini"><b>{nf(lifetime.calories / 1000, 1)}k</b><span>kcal total</span></div>
          </div>
          <div className="row small muted" style={{ marginTop: 14 }}><Droplets size={15} /> Meta de água: {nf((e?.waterMl ?? 2500) / 1000, 1)} L/dia</div>
        </div>
      </div>
    </div>
  );
}
