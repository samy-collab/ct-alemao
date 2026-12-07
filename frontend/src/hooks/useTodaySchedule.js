import { useCallback, useEffect, useState } from 'react';
import { schedulesApi } from '../api/services.js';
import { todayIso } from '../utils/date.js';

export const TODAY_EVENT = 'ct:today-changed';
/** Avisa a barra superior e o painel que treinos/cronograma mudaram. */
export const notifyTodayChanged = () => window.dispatchEvent(new Event(TODAY_EVENT));

function browserNotify(items) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const key = `ct_notified_${todayIso()}`;
  const pending = items.filter((i) => !i.done);
  if (!pending.length || localStorage.getItem(key)) return;
  localStorage.setItem(key, '1');
  new Notification('CT Alemão — treino de hoje', {
    body: pending.map((i) => `${i.time ? `${i.time} · ` : ''}${i.title}`).join('\n'),
    icon: '/logo.svg',
  });
}

export function useTodaySchedule() {
  const [items, setItems] = useState([]);
  const load = useCallback(() => {
    schedulesApi.today(todayIso()).then((r) => { setItems(r.items); browserNotify(r.items); }).catch(() => {});
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(TODAY_EVENT, load);
    // why: re-checks after midnight or when the tab regains focus, so the alert follows the real "today".
    window.addEventListener('focus', load);
    return () => { window.removeEventListener(TODAY_EVENT, load); window.removeEventListener('focus', load); };
  }, [load]);
  return { items, pending: items.filter((i) => !i.done), reload: load };
}
