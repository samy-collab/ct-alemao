export const nf = (n, digits = 0) =>
  n === null || n === undefined || Number.isNaN(n) ? '—'
    : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export const fmtDuration = (min) => {
  if (!min) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? ` ${String(m).padStart(2, '0')}min` : ''}` : `${m} min`;
};

export const initials = (name = '') =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

export const firstName = (name = '') => name.trim().split(/\s+/)[0] ?? '';

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export const FEELINGS = ['😫', '😕', '😐', '🙂', '🔥'];
