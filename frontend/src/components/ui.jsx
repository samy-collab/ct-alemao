import { Eye, EyeOff, LoaderCircle, X } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { activityUi } from '../utils/activities.js';

export const Spinner = ({ size = 18 }) => <LoaderCircle size={size} className="spin" aria-label="Carregando" />;

export function Button({ loading, children, variant = '', size = '', block, className = '', ...rest }) {
  const cls = ['btn', variant && `btn-${variant}`, size && `btn-${size}`, block && 'btn-block', className].filter(Boolean).join(' ');
  return (
    <button className={cls} disabled={loading || rest.disabled} {...rest}>
      {loading ? <Spinner /> : null}{children}
    </button>
  );
}

export function Field({ label, error, hint, icon: Icon, trailing, children, className = '', ...input }) {
  const id = useId();
  const control = children ?? (
    <input id={id} className={`input ${error ? 'invalid' : ''}`} aria-invalid={!!error} {...input} />
  );
  return (
    <div className={`field ${className}`}>
      {label && <label htmlFor={id}>{label}</label>}
      <div className="input-wrap">
        {Icon && <Icon size={17} className="lead" />}
        {control}
        {trailing && <div className="trail">{trailing}</div>}
      </div>
      {error ? <span className="field-error">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function PasswordField(props) {
  const [show, setShow] = useState(false);
  return (
    <Field {...props} type={show ? 'text' : 'password'}
      trailing={
        <button type="button" className="btn-ghost icon-btn" style={{ border: 0, background: 'transparent' }}
          onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
          {show ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      } />
  );
}

export function Select({ label, error, options, className = '', ...rest }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      {label && <label htmlFor={id}>{label}</label>}
      <select id={id} className="select" {...rest}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function Textarea({ label, className = '', ...rest }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      {label && <label htmlFor={id}>{label}</label>}
      <textarea id={id} className="textarea" {...rest} />
    </div>
  );
}

export function Switch({ checked, onChange, label }) {
  return (
    <label className="row" style={{ cursor: 'pointer' }}>
      <span className="switch">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span />
      </span>
      {label && <span className="small text-2">{label}</span>}
    </label>
  );
}

export function Modal({ title, onClose, children, footer, size = '' }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <div className="modal-back" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Fechar"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ title = 'Tem certeza?', message, confirmLabel = 'Excluir', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); try { await onConfirm(); onClose(); } finally { setBusy(false); } };
  return (
    <Modal title={title} onClose={onClose}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="danger" loading={busy} onClick={go}>{confirmLabel}</Button>
      </>}>
      <p className="text-2">{message}</p>
    </Modal>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon size={28} /></div>
      <h4>{title}</h4>
      {text && <p style={{ maxWidth: 360 }}>{text}</p>}
      {action}
    </div>
  );
}

export function ActivityIcon({ activity, size = 'md' }) {
  const { icon: Icon, color } = activityUi(activity);
  return (
    <span className={`act-icon ${size === 'sm' ? 'sm' : ''}`} style={{ '--c': color }}>
      <Icon size={size === 'sm' ? 16 : 21} />
    </span>
  );
}

export function PageHead({ title, subtitle, actions }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {actions && <div className="row-wrap">{actions}</div>}
    </div>
  );
}

export function Ring({ value, max, size = 104, stroke = 10, color, label, sub }) {
  const gid = useId();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFD43B" /><stop offset=".6" stopColor="#FF8A00" /><stop offset="1" stopColor="#E5121B" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#23232b" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color ?? `url(#${gid})`} strokeWidth={stroke} fill="none"
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} />
      </svg>
      <div className="ring-txt"><b>{label}</b><span>{sub}</span></div>
    </div>
  );
}

export function Progress({ value, max, color }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return <div className="progress"><i style={{ width: `${pct}%`, ...(color ? { background: color } : {}) }} /></div>;
}
