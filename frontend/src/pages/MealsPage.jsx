import {
  Apple, ChevronLeft, ChevronRight, Coffee, CookingPot, Droplets, Moon, Pencil, Pizza, Plus, Search, Soup, Sun, Sunset, Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { calendarApi, foodsApi, mealsApi } from '../api/services.js';
import { Button, ConfirmDialog, EmptyState, Field, Modal, PageHead, Progress, Ring, Select, Switch, Textarea } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync, useDebounced } from '../hooks/useAsync.js';
import { MEAL_TYPES } from '../utils/activities.js';
import { addDays, fmtLong, fromIso, todayIso } from '../utils/date.js';
import { nf } from '../utils/format.js';

const MEAL_ICON = { cafe: Coffee, lanche_manha: Apple, almoco: Soup, lanche: Sun, jantar: CookingPot, ceia: Moon };
const CUP_ML = 250;

function FoodCalculator({ onAdd }) {
  const [q, setQ] = useState('');
  const [grams, setGrams] = useState(100);
  const [sel, setSel] = useState(null);
  const term = useDebounced(q, 250);
  const { data } = useAsync(() => (term.length >= 2 ? foodsApi.search(term).then((r) => r.items) : Promise.resolve([])), [term]);
  const f = sel ? grams / 100 : 0;
  const calc = sel && {
    calories: Math.round(sel.per100g.kcal * f), proteinG: +(sel.per100g.proteinG * f).toFixed(1),
    carbsG: +(sel.per100g.carbsG * f).toFixed(1), fatG: +(sel.per100g.fatG * f).toFixed(1),
  };
  return (
    <div className="stack" style={{ gap: 10, padding: 14, borderRadius: 14, background: 'var(--bg-2)', border: '1px solid var(--border)' }}>
      <b className="small">🧮 Calculadora de alimentos (tabela por 100 g)</b>
      <Field icon={Search} placeholder="Buscar alimento: arroz, frango, banana…" value={q} onChange={(e) => { setQ(e.target.value); setSel(null); }} />
      {!sel && data?.length > 0 && (
        <div className="food-results">
          {data.map((it) => (
            <button type="button" key={it.id} onClick={() => setSel(it)}>
              <span>{it.name}</span><span className="muted">{nf(it.per100g.kcal)} kcal/100g</span>
            </button>
          ))}
        </div>
      )}
      {sel && (
        <div className="row-wrap">
          <span className="badge badge-gold">{sel.name}</span>
          <input className="input" type="number" min={1} max={5000} value={grams} onChange={(e) => setGrams(Number(e.target.value) || 0)}
            style={{ width: 110, height: 38 }} aria-label="Gramas" />
          <span className="small muted">g → <b className="text-2">{calc.calories} kcal</b> · P {calc.proteinG} · C {calc.carbsG} · G {calc.fatG}</span>
          <Button size="sm" variant="primary" type="button" onClick={() => { onAdd(`${sel.name} (${grams} g)`, calc); setSel(null); setQ(''); }}>
            <Plus size={15} /> Somar
          </Button>
        </div>
      )}
    </div>
  );
}

function MealModal({ meal, date, onClose, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState(() => ({
    date: meal?.date ?? date, mealType: meal?.mealType ?? 'almoco', time: meal?.time ?? '',
    description: meal?.description ?? '', calories: meal?.calories ?? '', proteinG: meal?.proteinG ?? '',
    carbsG: meal?.carbsG ?? '', fatG: meal?.fatG ?? '', isCheat: meal?.isCheat ?? false, notes: meal?.notes ?? '',
  }));
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const macroKcal = Math.round((Number(f.proteinG) || 0) * 4 + (Number(f.carbsG) || 0) * 4 + (Number(f.fatG) || 0) * 9);
  const add = (name, c) => setF((s) => ({
    ...s,
    description: s.description ? `${s.description}, ${name}` : name,
    calories: (Number(s.calories) || 0) + c.calories,
    proteinG: +((Number(s.proteinG) || 0) + c.proteinG).toFixed(1),
    carbsG: +((Number(s.carbsG) || 0) + c.carbsG).toFixed(1),
    fatG: +((Number(s.fatG) || 0) + c.fatG).toFixed(1),
  }));

  const save = async () => {
    if (f.description.trim().length < 2) return toast.error('Descreva a refeição.');
    setBusy(true);
    try {
      await (meal?.id ? mealsApi.update(meal.id, f) : mealsApi.create(f));
      toast.success(f.isCheat ? 'Refeição do lixo registrada 🍔 Aproveite sem culpa!' : 'Refeição salva!');
      onSaved();
    } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <Modal size="lg" title={meal?.id ? 'Editar refeição' : 'Nova refeição'} onClose={onClose}
      footer={<><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button variant="primary" loading={busy} onClick={save}>Salvar</Button></>}>
      <div className="form-grid-3">
        <Select label="Refeição" value={f.mealType} onChange={set('mealType')} options={MEAL_TYPES.map((m) => ({ value: m.key, label: m.label }))} />
        <Field label="Data" type="date" value={f.date} onChange={set('date')} />
        <Field label="Horário" type="time" value={f.time} onChange={set('time')} />
      </div>
      <FoodCalculator onAdd={add} />
      <Textarea label="O que você comeu?" placeholder="Ex.: Arroz, feijão, frango grelhado e salada" maxLength={200}
        value={f.description} onChange={set('description')} style={{ minHeight: 70 }} />
      <div className="form-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))' }}>
        <Field label="Proteínas (g)" type="number" min={0} step="0.1" value={f.proteinG} onChange={set('proteinG')} />
        <Field label="Carboidratos (g)" type="number" min={0} step="0.1" value={f.carbsG} onChange={set('carbsG')} />
        <Field label="Gorduras (g)" type="number" min={0} step="0.1" value={f.fatG} onChange={set('fatG')} />
        <Field label="Calorias (kcal)" type="number" min={0} value={f.calories} onChange={set('calories')}
          placeholder={macroKcal ? String(macroKcal) : 'auto'} hint={macroKcal ? `Pelos macros: ${macroKcal} kcal` : 'Vazio = calcula pelos macros'} />
      </div>
      <div className={`row ${f.isCheat ? 'alert alert-error' : ''}`} style={{ padding: f.isCheat ? undefined : 0 }}>
        <Switch checked={f.isCheat} onChange={set('isCheat')} label="Refeição do lixo (cheat meal) 🍔" />
      </div>
      <Textarea label="Observações" maxLength={500} value={f.notes} onChange={set('notes')} style={{ minHeight: 60 }} />
    </Modal>
  );
}

export default function MealsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const date = params.get('data') ?? todayIso();
  const setDate = (d) => setParams(d === todayIso() ? {} : { data: d });
  const { data, reload, setData } = useAsync(() => mealsApi.list(date, date), [date]);
  const cal = useAsync(() => calendarApi.month(fromIso(date).getFullYear(), fromIso(date).getMonth() + 1), [date]);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const water = data?.water[date] ?? 0;

  const e = user?.energy;
  const target = e?.target ?? 2000;
  const totals = data?.totals ?? { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 };
  const isCheatDay = !!cal.data?.days[date]?.marks?.lixo;
  const waterGoal = e?.waterMl ?? 2500;
  const cups = Math.max(8, Math.ceil(waterGoal / CUP_ML));

  const saveWater = async (ml) => {
    const v = Math.max(0, Math.min(20000, ml));
    const previous = water;
    setData({ ...data, water: { ...data.water, [date]: v } });
    try { await mealsApi.setWater(date, v); } catch (err) {
      setData({ ...data, water: { ...data.water, [date]: previous } });
      toast.error(err.message);
    }
  };
  const toggleCheat = async () => {
    try {
      if (isCheatDay) await calendarApi.unmark(date, 'lixo');
      else await calendarApi.mark(date, 'lixo', null);
      toast.success(isCheatDay ? 'Dia do lixo removido.' : 'Dia do lixo marcado no calendário 🍕');
      cal.reload();
    } catch (err) { toast.error(err.message); }
  };

  return (
    <>
      <PageHead title="Refeições" subtitle="Controle calorias, macros e hidratação do dia."
        actions={<button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={18} /> Nova refeição</button>} />

      <div className="card row between" style={{ marginBottom: 20, flexWrap: 'wrap' }}>
        <div className="date-nav">
          <button className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Dia anterior"><ChevronLeft size={18} /></button>
          <div className="label">{fmtLong(date)}</div>
          <button className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Próximo dia"><ChevronRight size={18} /></button>
          {date !== todayIso() && <button className="btn btn-sm btn-ghost" onClick={() => setDate(todayIso())}>Hoje</button>}
        </div>
        <button className={`btn btn-sm ${isCheatDay ? 'btn-danger' : ''}`} onClick={toggleCheat}>
          <Pizza size={16} /> {isCheatDay ? 'Dia do lixo ✓' : 'Marcar dia do lixo'}
        </button>
      </div>

      {isCheatDay && (
        <div className="alert alert-error" style={{ marginBottom: 20 }}>
          <Pizza size={17} /> <span><b>Dia do lixo!</b> Aproveite com moderação — amanhã é dia de voltar ao foco. 💪</span>
        </div>
      )}

      <div className="grid grid-3" style={{ alignItems: 'start' }}>
        <div className="stack span-2" style={{ gap: 18 }}>
          {!data ? <div className="skeleton" style={{ height: 300 }} /> : data.items.length === 0 ? (
            <div className="card"><EmptyState icon={Soup} title="Nenhuma refeição registrada" text="Adicione o que você comeu e acompanhe seus macros."
              action={<button className="btn btn-primary btn-sm" onClick={() => setEditing({})}><Plus size={16} /> Adicionar refeição</button>} /></div>
          ) : MEAL_TYPES.map((t) => {
            const items = data.items.filter((m) => m.mealType === t.key);
            if (!items.length) return null;
            const Icon = MEAL_ICON[t.key] ?? Sunset;
            return (
              <div key={t.key} className="card meal-group">
                <div className="meal-group-head"><span className="mi"><Icon size={16} /></span> {t.label}
                  <span className="muted small" style={{ marginLeft: 'auto' }}>{nf(items.reduce((s, m) => s + m.calories, 0))} kcal</span></div>
                {items.map((m) => (
                  <div key={m.id} className={`meal-item ${m.isCheat ? 'cheat' : ''}`}>
                    <div className="grow">
                      <div className="row-wrap" style={{ gap: 8 }}><b>{m.description}</b>{m.isCheat && <span className="badge badge-red"><Pizza size={11} /> Lixo</span>}</div>
                      <div className="macro-row">
                        {m.time && <span>{m.time}</span>}
                        <span>P <b>{nf(m.proteinG, 1)}g</b></span><span>C <b>{nf(m.carbsG, 1)}g</b></span><span>G <b>{nf(m.fatG, 1)}g</b></span>
                      </div>
                    </div>
                    <span className="badge badge-gold">{nf(m.calories)} kcal</span>
                    <button className="icon-btn" onClick={() => setEditing(m)} aria-label="Editar"><Pencil size={15} /></button>
                    <button className="icon-btn danger" onClick={() => setDeleting(m)} aria-label="Excluir"><Trash2 size={15} /></button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        <div className="stack" style={{ gap: 18 }}>
          <div className="card stack">
            <div className="card-title" style={{ margin: 0 }}><h3>Resumo do dia</h3></div>
            <div className="center"><Ring size={150} stroke={13} value={totals.calories} max={target}
              label={nf(totals.calories)} sub={`de ${nf(target)} kcal`} /></div>
            <p className="small muted" style={{ textAlign: 'center' }}>
              {totals.calories > target ? `${nf(totals.calories - target)} kcal acima da meta` : `Restam ${nf(target - totals.calories)} kcal`}
            </p>
            {[
              { k: 'proteinG', t: 'protein_g', label: 'Proteínas', color: '#ef4444' },
              { k: 'carbsG', t: 'carbs_g', label: 'Carboidratos', color: '#ffcf33' },
              { k: 'fatG', t: 'fat_g', label: 'Gorduras', color: '#3b82f6' },
            ].map((m) => (
              <div key={m.k}>
                <div className="row between small"><span className="text-2">{m.label}</span><span><b>{nf(totals[m.k])}</b><span className="muted"> / {e ? nf(e.macros[m.t]) : '—'} g</span></span></div>
                <Progress value={totals[m.k]} max={e?.macros[m.t] ?? 0} color={m.color} />
              </div>
            ))}
            {!e && <p className="tiny muted">Complete peso/altura/sexo no perfil para metas personalizadas.</p>}
          </div>

          <div className="card stack">
            <div className="card-title" style={{ margin: 0 }}><h3><Droplets size={18} /> Hidratação</h3>
              <span className="small"><b>{nf(water / 1000, 2)} L</b><span className="muted"> / {nf(waterGoal / 1000, 1)} L</span></span></div>
            <div className="water">
              {Array.from({ length: cups }, (_, i) => {
                const fill = Math.max(0, Math.min(1, (water - i * CUP_ML) / CUP_ML));
                return <button key={i} className="cup" style={{ '--fill': `${fill * 100}%` }} aria-label={`${(i + 1) * CUP_ML} ml`}
                  onClick={() => saveWater((i + 1) * CUP_ML === water ? i * CUP_ML : (i + 1) * CUP_ML)} />;
              })}
            </div>
            <div className="row">
              <button className="btn btn-sm" onClick={() => saveWater(water - CUP_ML)}>− 250 ml</button>
              <button className="btn btn-sm btn-primary" onClick={() => saveWater(water + CUP_ML)}>+ 250 ml</button>
              <button className="btn btn-sm" onClick={() => saveWater(water + 500)}>+ 500 ml</button>
            </div>
          </div>
        </div>
      </div>

      {editing && <MealModal meal={editing.id ? editing : null} date={date} onClose={() => setEditing(null)}
        onSaved={() => { setEditing(null); reload(); }} />}
      {deleting && <ConfirmDialog title="Excluir refeição" message={`Excluir "${deleting.description}"?`} onClose={() => setDeleting(null)}
        onConfirm={async () => { await mealsApi.remove(deleting.id); toast.success('Refeição excluída.'); reload(); }} />}
    </>
  );
}
