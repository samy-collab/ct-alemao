import { ArrowRight, Lock, Mail, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Field, PasswordField } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { AuthLayout } from './AuthLayout.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form);
      navigate(location.state?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err.message);
      setForm((f) => ({ ...f, password: '' }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <h2>Bem-vindo de volta 💪</h2>
      <p className="sub">Entre para continuar sua evolução.</p>
      <form className="stack" onSubmit={submit} noValidate>
        {error && <div className="alert alert-error"><TriangleAlert size={17} /> {error}</div>}
        <Field label="E-mail" icon={Mail} type="email" autoComplete="email" placeholder="voce@email.com"
          value={form.email} onChange={set('email')} required autoFocus maxLength={254} />
        <PasswordField label="Senha" icon={Lock} autoComplete="current-password" placeholder="Sua senha"
          value={form.password} onChange={set('password')} required maxLength={200} />
        <Button variant="primary" size="lg" block loading={busy} type="submit">
          Entrar no CT {!busy && <ArrowRight size={18} />}
        </Button>
      </form>
      <p className="auth-switch">Ainda não treina com a gente? <Link to="/cadastro">Criar conta</Link></p>
    </AuthLayout>
  );
}
