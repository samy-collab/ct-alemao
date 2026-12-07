import { BellRing, CalendarClock, Clock, Plus, Timer, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { schedulesApi } from '../api/services.js';
import { Button, ConfirmDialog, Field, Modal, PageHead, Select, Spinner, Switch, Textarea } from '../components/ui.jsx';
import { useActivities } from '../context/ActivitiesContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { notifyTodayChanged, useTodaySchedule } from '../hooks/useTodaySchedule.js';
import { activityUi } from '../utils/activities.js';
import { WEEKDAYS } from '../utils/date.js';
import { fmtDuration } from '../utils/format.js';

const ORDER = [1, 2, 3, 4, 5, 6, 0];

function ScheduleModal({ item, onClose, onSaved, onDelete }) {
  const toast = useToast();
  const { list } = useActivities();
  const [f, setF] = useState(() => ({
    weekday: item?.weekday ?? new Date().getDay(), activity: item?.activity ?? 'musculacao', title: item?.title ?? '',
    time: item?.time ?? '', durationMin: item?.durationMin ?? '', notes: item?.notes ?? '', active: item?.active ?? true,
  }));
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));

  const save = async () => {
    if (f.title.trim().length < 2) return toast.error('Dê um título ao treino.');
    setBusy(true);
    try {
      const data = { ...f, weekday: Number(f.weekday) };
      await (item?.id ? schedulesApi.update(item.id, data) : schedulesApi.create(data));
      toast.success('Cronograma salvo!');
      onSaved();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <Modal title={item?.id ? 'Editar treino do cronograma' : 'Adicionar ao cronograma'} onClose={onClose}
      footer={<>
        {item?.id && <Button variant="danger" onClick={onDelete} style={{ marginRight: 'auto' }}><Trash2 size={16} /> Excluir</Button>}
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" loading={busy} onClick={save}>Salvar</Button>
      </>}>
      <div className="form-grid">
        <Select label="Dia da semana" value={f.weekday} onChange={set('weekday')}
          options={ORDER.map((d) => ({ value: d, label: WEEKDAYS[d] }))} />
        <Select label="Modalidade" value={f.activity} onChange={set('activity')}
          options={list.map((a) => ({ value: a.key, label: a.label }))} />
        <Field className="full" label="Título" placeholder="Ex.: Treino A – Superiores" maxLength={100} value={f.title} onChange={set('title')} />
        <Field label="Horário" type="time" value={f.time} onChange={set('time')} />
        <Field label="Duração prevista (min)" type="number" min={1} value={f.durationMin} onChange={set('durationMin')} />
        <Textarea className="full" label="Observações" maxLength={500} value={f.notes} onChange={set('notes')}
          placeholder="Ex.: foco em carga, levar tênis de corrida…" />
        <div className="full"><Switch checked={f.active} onChange={set('active')} label="Ativo (gera alerta no dia)" /></div>
      </div>
    </Modal>
  );
}

export default function SchedulePage() {
  const toast = useToast();
  const { data, loading, reload } = useAsync(() => schedulesApi.list().then((r) => r.items), []);
  const { items: today } = useTodaySchedule();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const todayWd = new Date().getDay();
  const doneIds = new Set(today.filter((t) => t.done).map((t) => t.id));
  const saved = () => { setEditing(null); reload(); notifyTodayChanged(); };

  return (
    <>
      <PageHead title="Cronograma semanal" subtitle="Planeje a semana. No dia, o CT te avisa do treino programado."
        actions={<button className="btn btn-primary" onClick={() => setEditing({ weekday: todayWd })}><Plus size={18} /> Adicionar treino</button>} />

      <div className="alert alert-info" style={{ marginBottom: 20 }}>
        <BellRing size={17} />
        <span>O alerta aparece no <b>painel</b> e no <b>sino</b> do topo. Ao registrar um treino da mesma modalidade no dia, ele é marcado como concluído ✅.
          Ative também as notificações do navegador pelo sino.</span>
      </div>

      {loading && !data ? <div className="center" style={{ height: 240 }}><Spinner size={28} /></div> : (
        <div className="week-board">
          {ORDER.map((wd) => {
            const items = data.filter((s) => s.weekday === wd);
            return (
              <div key={wd} className={`week-col ${wd === todayWd ? 'today' : ''}`}>
                <h4>{WEEKDAYS[wd]} {wd === todayWd && <span className="badge badge-gold">Hoje</span>}</h4>
                {items.map((s) => (
                  <div key={s.id} className={`sched-item ${s.active ? '' : 'inactive'}`} style={{ '--c': activityUi(s.activity).color }}
                    onClick={() => setEditing(s)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setEditing(s)}>
                    <b>{s.title} {doneIds.has(s.id) && '✅'}</b>
                    <span>{s.activityLabel}</span>
                    {(s.time || s.durationMin) && (
                      <span>{s.time && <><Clock size={12} /> {s.time}</>} {s.durationMin && <><Timer size={12} /> {fmtDuration(s.durationMin)}</>}</span>
                    )}
                  </div>
                ))}
                {items.length === 0 && <div className="tiny muted" style={{ textAlign: 'center', padding: '20px 0' }}><CalendarClock size={18} /><br />Descanso</div>}
                <button className="btn btn-sm btn-ghost" style={{ marginTop: 'auto' }} onClick={() => setEditing({ weekday: wd })}><Plus size={15} /> Adicionar</button>
              </div>
            );
          })}
        </div>
      )}

      {editing && <ScheduleModal item={editing} onClose={() => setEditing(null)} onSaved={saved}
        onDelete={() => { setDeleting(editing); setEditing(null); }} />}
      {deleting && <ConfirmDialog title="Remover do cronograma" message={`Remover "${deleting.title}" de ${WEEKDAYS[deleting.weekday]}?`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => { await schedulesApi.remove(deleting.id); toast.success('Removido do cronograma.'); reload(); notifyTodayChanged(); }} />}
    </>
  );
}
