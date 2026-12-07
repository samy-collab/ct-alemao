import { CalendarDays, Camera, Dumbbell, Flame, ShieldCheck, UtensilsCrossed } from 'lucide-react';
import { FlagBand, Logo } from '../components/Logo.jsx';

const FEATURES = [
  { icon: Dumbbell, title: 'Todos os esportes', text: 'Musculação, corrida, futebol e +' },
  { icon: Flame, title: 'Calorias automáticas', text: 'Cálculo por MET e seu peso' },
  { icon: UtensilsCrossed, title: 'Refeições & macros', text: 'Inclusive o dia do lixo 🍔' },
  { icon: CalendarDays, title: 'Cronograma com alerta', text: 'Saiba o treino de hoje' },
  { icon: Camera, title: 'Fotos de evolução', text: 'Acompanhe seu shape' },
  { icon: ShieldCheck, title: 'Dados protegidos', text: 'Sessão segura e criptografada' },
];

export function AuthLayout({ children }) {
  return (
    <div className="auth">
      <section className="auth-hero">
        <div className="hero-ring" aria-hidden="true" />
        <Logo size={52} />
        <div>
          <FlagBand />
          <h1 style={{ marginTop: 22 }}>Disciplina hoje.<br /><span className="gradient-text">Resultado amanhã.</span></h1>
          <p className="lead">Registre cada treino, controle o que você come e veja sua evolução no calendário — tudo no seu CT.</p>
          <div className="hero-features">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="hero-feature">
                <div className="fi"><Icon size={18} /></div>
                <div><b>{title}</b><span>{text}</span></div>
              </div>
            ))}
          </div>
        </div>
        <p className="tiny muted">© {new Date().getFullYear()} CT Alemão · Força • Disciplina • Evolução</p>
      </section>
      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-mobile-logo"><Logo size={46} /></div>
          {children}
          <div className="trust"><ShieldCheck size={14} /> Conexão protegida · senha criptografada com bcrypt</div>
        </div>
      </main>
    </div>
  );
}
