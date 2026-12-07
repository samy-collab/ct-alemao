import { BedDouble, CalendarDays, ChevronLeft, ChevronRight, Flame, Pizza, Plus, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { calendarApi, schedulesApi } from '../api/services.js';
import { ActivityIcon, Button, Field, PageHead } from '../components/ui.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { activityUi } from '../utils/activities.js';
import { fmtLong, fromIso, monthGrid, MONTHS, todayIso, WEEKDAYS_SHORT } from '../utils/date.js';
import { nf } from '../utils/format.js';

function DayPanel({ date, info, scheduled, onChanged }) {
  const toast = useToast();
  const [note, setNote] = useState(info?.marks?.lixo?.note ?? '');
  const [busy, setBusy] = useState('');
  const marks = info?.marks ?? {};

  const toggle = async (kind) => {
    setBusy(kind);
    try {
      if (marks[kind]) await calendarApi.unmark(date, kind);
      else await calendarApi.mark(date, kind, kind === 'lixo' ? note : null);
      toast.success(marks[kind] ? 'Marcação removida.' : kind === 'lixo' ? 'Dia do lixo salvo no calendário 🍔' : 'Dia de descanso marcado 😴');
      onChanged();
    } catch (e) { toast.error(e.message); } finally { setBusy(''); }
  };

  return (
    <div className="card day-panel stack">
      <div>
        <span className="badge badge-gold">{date === todayIso() ? 'Hoje' : 'Dia selecionado'}</span>
        <h3 style={{ fontSize: 19, marginTop: 8 }}>{fmtLong(date)}</h3>
      </div>
      <div className="grid grid-2" style={{ gap: 10 }}>
        <div className="calc-out"><span className="tiny muted">Gasto em treino</span><b style={{ fontSize: 20 }}>{nf(info?.burned ?? 0)} kcal</b></div>
        <div className="calc-out"><span className="tiny muted">Consumido</span><b style={{ fontSize: 20 }}>{nf(info?.consumed ?? 0)} kcal</b></div>
      </div>

      {scheduled.length > 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <b className="small text-2">Programado no cronograma</b>
          {scheduled.map((s) => (
            <div key={s.id} className="sched-pill"><ActivityIcon activity={s.activity} size="sm" />
              <div className="grow small"><b>{s.title}</b><div className="tiny muted">{s.time ?? 'Sem horário'}</div></div></div>
          ))}
        </div>
      )}

      <div className="stack" style={{ gap: 8 }}>
        <b className="small text-2">Treinos ({info?.workouts.length ?? 0})</b>
        {info?.workouts.map((w) => (
          <Link key={w.id} to={`/treinos/${w.id}`} className="sched-pill"><ActivityIcon activity={w.activity} size="sm" />
            <div className="grow small"><b>{w.title}</b></div><span className="badge badge-gold"><Flame size={11} /> {nf(w.calories)}</span></Link>
        ))}
        <Link to={`/treinos/novo?data=${date}`} className="btn btn-sm"><Plus size={15} /> Registrar treino neste dia</Link>
        <Link to={`/refeicoes?data=${date}`} className="btn btn-sm btn-ghost"><UtensilsCrossed size={15} /> Refeições do dia ({info?.meals ?? 0})</Link>
      </div>

      <div className="divider" />
      <div className="stack" style={{ gap: 10 }}>
        <b className="small text-2">Marcações</b>
        {!marks.lixo && <Field placeholder="Nota do dia do lixo (ex.: rodízio de pizza 🍕)" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />}
        {marks.lixo?.note && <div className="alert alert-error small"><Pizza size={15} /> {marks.lixo.note}</div>}
        <Button variant={marks.lixo ? 'danger' : ''} loading={busy === 'lixo'} onClick={() => toggle('lixo')}>
          <Pizza size={16} /> {marks.lixo ? 'Remover dia do lixo' : 'Salvar como dia do lixo'}
        </Button>
        <Button variant="ghost" loading={busy === 'descanso'} onClick={() => toggle('descanso')}>
          <BedDouble size={16} /> {marks.descanso ? 'Remover descanso' : 'Marcar como descanso'}
        </Button>
      </div>
    </div>
  );
}

export default function CalendarPage() {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 });
  const [selected, setSelected] = useState(todayIso());
  const { data, reload } = useAsync(() => calendarApi.month(ym.y, ym.m), [ym.y, ym.m]);
  const sched = useAsync(() => schedulesApi.list().then((r) => r.items.filter((s) => s.active)), []);
  const grid = monthGrid(ym.y, ym.m);
  const today = todayIso();
  const days = data?.days ?? {};
  const byWeekday = (wd) => (sched.data ?? []).filter((s) => s.weekday === wd);
  const move = (delta) => setYm(({ y, m }) => {
    const d = new Date(y, m - 1 + delta, 1);
    return { y: d.getFullYear(), m: d.getMonth() + 1 };
  });
  const goToday = () => { setYm({ y: now.getFullYear(), m: now.getMonth() + 1 }); setSelected(today); };
  const monthTotals = Object.values(days).reduce((a, d) => ({
    workouts: a.workouts + d.workouts.length, burned: a.burned + d.burned, lixo: a.lixo + (d.marks.lixo ? 1 : 0),
  }), { workouts: 0, burned: 0, lixo: 0 });

  return (
    <>
      <PageHead title="Calendário" subtitle="Seu mês de treinos, refeições e dias do lixo — sempre atualizado com hoje."
        actions={<div className="row">
          <button className="icon-btn" onClick={() => move(-1)} aria-label="Mês anterior"><ChevronLeft size={18} /></button>
          <b style={{ minWidth: 150, textAlign: 'center', fontSize: 16 }}>{MONTHS[ym.m - 1]} {ym.y}</b>
          <button className="icon-btn" onClick={() => move(1)} aria-label="Próximo mês"><ChevronRight size={18} /></button>
          <button className="btn btn-sm" onClick={goToday}><CalendarDays size={15} /> Hoje</button>
        </div>} />

      <div className="row-wrap" style={{ marginBottom: 16 }}>
        <span className="badge badge-gold">{monthTotals.workouts} treinos no mês</span>
        <span className="badge"><Flame size={12} /> {nf(monthTotals.burned)} kcal gastas</span>
        <span className="badge badge-red"><Pizza size={12} /> {monthTotals.lixo} dias do lixo</span>
        <span className="tiny muted" style={{ marginLeft: 'auto' }}>Barra laranja = treino programado no cronograma</span>
      </div>

      <div className="cal-layout">
        <div className="card" style={{ padding: 14 }}>
          <div className="cal" style={{ marginBottom: 8 }}>{WEEKDAYS_SHORT.map((d) => <div key={d} className="cal-head">{d}</div>)}</div>
          <div className="cal">
            {grid.map((c) => {
              const info = days[c.iso];
              const cls = ['cal-day', !c.inMonth && 'out', c.iso === today && 'today', c.iso === selected && 'selected', info?.marks?.lixo && 'lixo']
                .filter(Boolean).join(' ');
              return (
                <button key={c.iso} className={cls} onClick={() => setSelected(c.iso)} aria-label={fmtLong(c.iso)}>
                  <span className="num">{c.day}</span>
                  <span className="corner">
                    {info?.marks?.lixo && <Pizza size={14} color="#ff6b70" />}
                    {info?.marks?.descanso && <BedDouble size={14} color="#93c5fd" />}
                  </span>
                  {info?.workouts.length > 0 && (
                    <span className="dots">{info.workouts.slice(0, 5).map((w) => <i key={w.id} className="dot" style={{ '--c': activityUi(w.activity).color }} title={w.title} />)}</span>
                  )}
                  {info && (info.burned > 0 || info.consumed > 0) && (
                    <span className="kc">
                      {info.burned > 0 && <span>🔥 <b>{nf(info.burned)}</b></span>}
                      {info.consumed > 0 && <span>🍽 <b>{nf(info.consumed)}</b></span>}
                    </span>
                  )}
                  {byWeekday(c.weekday).length > 0 && c.iso >= today && <span className="sched-mark" />}
                </button>
              );
            })}
          </div>
        </div>
        <DayPanel key={`${selected}-${JSON.stringify(days[selected]?.marks ?? {})}`} date={selected} info={days[selected]}
          scheduled={byWeekday(fromIso(selected).getDay())} onChanged={reload} />
      </div>
    </>
  );
}
