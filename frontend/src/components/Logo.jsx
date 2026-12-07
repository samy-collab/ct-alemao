import { useId } from 'react';

/** Marca CT Alemão: hexágono com halter e pico ascendente (força + evolução). */
export function LogoMark({ size = 40 }) {
  const id = useId();
  const g = `url(#${id})`;
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFD43B" /><stop offset=".55" stopColor="#FF8A00" /><stop offset="1" stopColor="#E5121B" />
        </linearGradient>
      </defs>
      <path d="M32 3 57 17.5v29L32 61 7 46.5v-29Z" fill="#141417" stroke={g} strokeWidth="3.5" strokeLinejoin="round" />
      <g fill={g}>
        <rect x="12.5" y="17" width="5" height="14" rx="1.6" /><rect x="18.5" y="19.5" width="3.5" height="9" rx="1.2" />
        <rect x="46.5" y="17" width="5" height="14" rx="1.6" /><rect x="42" y="19.5" width="3.5" height="9" rx="1.2" />
        <rect x="22" y="22.2" width="20" height="3.6" rx="1.8" />
      </g>
      <path d="M19 50 32 33l13 17" stroke={g} strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25.6 44.5h12.8" stroke="#E5121B" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ size = 40, tagline = true }) {
  return (
    <div className="logo">
      <LogoMark size={size} />
      <div className="logo-word">
        <strong><span className="gradient-text">CT</span> ALEMÃO</strong>
        {tagline && <span>Treino • Foco • Evolução</span>}
      </div>
    </div>
  );
}

export const FlagBand = () => <div className="flag-band" aria-hidden="true"><i /><i /><i /></div>;
