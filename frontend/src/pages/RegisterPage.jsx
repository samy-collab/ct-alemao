import { ArrowRight, Cake, Check, Lock, Mail, TriangleAlert, User, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Field, PasswordField } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { toIso } from '../utils/date.js';
import { AuthLayout } from './AuthLayout.jsx';

const RULES = [
  { test: (p) => p.length >= 8, label: '8+ caracteres' },
  { test: (p) => /[A-Z]/.test(p), label: 'Letra maiúscula' },
  { test: (p) => /[a-z]/.test(p), label: 'Letra minúscula' },
  { test: (p) => /\d/.test(p), label: 'Número' },
  { test: (p) => /[^A-Za-z0-9]/.test(p), label: 'Caractere especial' },
];
const STRENGTH_COLORS = ['#e5121b', '#ff5a1f', '#ff8a00', '#ffcf33', '#22c55e'];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Informe seu nome completo.';
  else if (!/^[\p{L}][\p{L} .'-]*$/u.test(f.name.trim())) e.name = 'Use apenas letras.';
  if (!EMAIL.test(f.email.trim())) e.email = 'E-mail inválido.';
  if (!f.birthDate) e.birthDate = 'Informe sua data de nascimento.';
  if (!RULES.every((r) => r.test(f.password))) e.password = 'A senha não atende aos requisitos.';
  if (f.confirmPassword !== f.password) e.confirmPassword = 'As senhas não coincidem.';
  return e;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', birthDate: '', password: '', confirmPassword: '' });
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const errors = useMemo(() => validate(form), [form]);
  const score = RULES.filter((r) => r.test(form.password)).length;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }));
  const err = (k) => (touched[k] ? errors[k] : undefined);
  const maxBirth = toIso(new Date(new Date().getFullYear() - 10, new Date().getMonth(), new Date().getDate()));

  const submit = async (e) => {
    e.preventDefault();
    setTouched({ name: 1, email: 1, birthDate: 1, password: 1, confirmPassword: 1 });
    if (Object.keys(errors).length) return;
    setServerError('');
    setBusy(true);
    try {
      await register(form);
      toast.success('Conta criada! Bem-vindo ao CT Alemão 🔥');
      navigate('/perfil?novo=1', { replace: true });
    } catch (ex) {
      setServerError(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <h2>Crie sua conta</h2>
      <p className="sub">Leva menos de um minuto. Seu primeiro treino te espera.</p>
      <form className="stack" onSubmit={submit} noValidate>
        {serverError && <div className="alert alert-error"><TriangleAlert size={17} /> {serverError}</div>}
        <Field label="Nome completo" icon={User} autoComplete="name" placeholder="Como devemos te chamar?"
          value={form.name} onChange={set('name')} onBlur={blur('name')} error={err('name')} maxLength={80} autoFocus />
        <Field label="E-mail" icon={Mail} type="email" autoComplete="email" placeholder="voce@email.com"
          value={form.email} onChange={set('email')} onBlur={blur('email')} error={err('email')} maxLength={254} />
        <Field label="Data de nascimento" icon={Cake} type="date" min="1906-01-01" max={maxBirth}
          value={form.birthDate} onChange={set('birthDate')} onBlur={blur('birthDate')} error={err('birthDate')} />
        <PasswordField label="Senha" icon={Lock} autoComplete="new-password" placeholder="Crie uma senha forte"
          value={form.password} onChange={set('password')} onBlur={blur('password')} error={err('password')} maxLength={72} />
        {form.password && (
          <div>
            <div className="strength">
              {RULES.map((_, i) => <i key={i} style={{ background: i < score ? STRENGTH_COLORS[score - 1] : undefined }} />)}
            </div>
            <ul className="checklist">
              {RULES.map((r) => {
                const ok = r.test(form.password);
                return <li key={r.label} className={ok ? 'ok' : ''}>{ok ? <Check size={13} /> : <X size={13} />} {r.label}</li>;
              })}
            </ul>
          </div>
        )}
        <PasswordField label="Confirme a senha" icon={Lock} autoComplete="new-password" placeholder="Repita a senha"
          value={form.confirmPassword} onChange={set('confirmPassword')} onBlur={blur('confirmPassword')}
          error={err('confirmPassword')} maxLength={72} />
        <Button variant="primary" size="lg" block loading={busy} type="submit">
          Criar minha conta {!busy && <ArrowRight size={18} />}
        </Button>
      </form>
      <p className="auth-switch">Já tem conta? <Link to="/login">Entrar</Link></p>
    </AuthLayout>
  );
}
