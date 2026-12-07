import {
  Bell, BellRing, Calculator, CalendarClock, CalendarDays, CircleCheck, Circle, Dumbbell, Images,
  LayoutDashboard, LogOut, Menu, UserRound, UtensilsCrossed,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTodaySchedule } from '../hooks/useTodaySchedule.js';
import { fmtLong, todayIso } from '../utils/date.js';
import { initials } from '../utils/format.js';
import { FlagBand, Logo } from './Logo.jsx';
import { ActivityIcon } from './ui.jsx';

const NAV = [
  { group: 'Principal', items: [
    { to: '/', label: 'Painel', icon: LayoutDashboard, end: true },
    { to: '/treinos', label: 'Treinos', icon: Dumbbell },
    { to: '/cronograma', label: 'Cronograma', icon: CalendarClock, badge: true },
    { to: '/refeicoes', label: 'Refeições', icon: UtensilsCrossed },
    { to: '/calendario', label: 'Calendário', icon: CalendarDays },
  ] },
  { group: 'Ferramentas', items: [
    { to: '/galeria', label: 'Galeria', icon: Images },
    { to: '/calculadoras', label: 'Calculadoras', icon: Calculator },
    { to: '/perfil', label: 'Meu perfil', icon: UserRound },
  ] },
];

function TodayBell({ items, pending }) {
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'));
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const enable = async () => setPerm(await Notification.requestPermission());

  return (
    <div className="bell" ref={ref} style={{ position: 'relative' }}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label="Alertas de hoje">
        {pending.length ? <BellRing size={18} /> : <Bell size={18} />}
      </button>
      {pending.length > 0 && <span className="dot">{pending.length}</span>}
      {open && (
        <div className="popover stack" style={{ gap: 10 }}>
          <div className="row between"><b>Treinos de hoje</b><span className="badge">{items.length}</span></div>
          {items.length === 0 && <p className="muted small">Nada no cronograma para hoje. Dia livre? 😎</p>}
          {items.map((i) => (
            <div key={i.id} className={`sched-pill ${i.done ? 'done' : ''}`}>
              <ActivityIcon activity={i.activity} size="sm" />
              <div className="grow"><div className="t small bold">{i.title}</div>
                <div className="tiny muted">{i.time ?? 'Sem horário'} · {i.activityLabel}</div></div>
              {i.done ? <CircleCheck size={18} color="#22c55e" /> : <Circle size={18} color="#7c7c88" />}
            </div>
          ))}
          {perm === 'default' && (
            <button className="btn btn-sm" onClick={enable}><BellRing size={15} /> Ativar notificações do navegador</button>
          )}
          <Link to="/cronograma" className="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>Ver cronograma</Link>
        </div>
      )}
    </div>
  );
}

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const { items, pending } = useTodaySchedule();
  const [menuPath, setMenuPath] = useState(location.pathname);
  if (menuPath !== location.pathname) { setMenuPath(location.pathname); setMenu(false); }

  const doLogout = async () => { await logout(); navigate('/login'); };

  return (
    <div className="shell">
      <aside className={`sidebar ${menu ? 'open' : ''}`}>
        <Link to="/" className="logo-link"><Logo size={42} /></Link>
        <nav className="nav">
          {NAV.map((g) => (
            <div key={g.group} className="nav">
              <div className="nav-label">{g.group}</div>
              {g.items.map(({ to, label, icon: Icon, end, badge }) => (
                <NavLink key={to} to={to} end={end}>
                  <Icon size={19} /> {label}
                  {badge && pending.length > 0 && <span className="count">{pending.length}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <FlagBand />
          <div className="user-chip">
            <div className="avatar">{initials(user?.name)}</div>
            <div className="who grow"><b>{user?.name}</b><span>{user?.email}</span></div>
            <button className="icon-btn danger" onClick={doLogout} aria-label="Sair" title="Sair"><LogOut size={17} /></button>
          </div>
        </div>
      </aside>
      <div className={`scrim ${menu ? 'open' : ''}`} onClick={() => setMenu(false)} />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setMenu(true)} aria-label="Abrir menu"><Menu size={19} /></button>
          <div className="today"><CalendarDays size={17} /> <span>{fmtLong(todayIso())}</span></div>
          <div className="grow" />
          <TodayBell items={items} pending={pending} />
          <Link to="/perfil" className="avatar" title="Meu perfil">{initials(user?.name)}</Link>
        </header>
        <main className="content" key={location.pathname}><Outlet /></main>
      </div>
    </div>
  );
}
