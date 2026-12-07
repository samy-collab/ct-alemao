import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { LogoMark } from './components/Logo.jsx';
import { ActivitiesProvider } from './context/ActivitiesContext.jsx';
import { useAuth } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const WorkoutsPage = lazy(() => import('./pages/WorkoutsPage.jsx'));
const WorkoutFormPage = lazy(() => import('./pages/WorkoutFormPage.jsx'));
const WorkoutDetailPage = lazy(() => import('./pages/WorkoutDetailPage.jsx'));
const SchedulePage = lazy(() => import('./pages/SchedulePage.jsx'));
const MealsPage = lazy(() => import('./pages/MealsPage.jsx'));
const CalendarPage = lazy(() => import('./pages/CalendarPage.jsx'));
const GalleryPage = lazy(() => import('./pages/GalleryPage.jsx'));
const CalculatorsPage = lazy(() => import('./pages/CalculatorsPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));

const Splash = () => <div className="splash"><LogoMark size={72} /></div>;

function Private({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <ActivitiesProvider>{children}</ActivitiesProvider>;
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Suspense fallback={<Splash />}>
      <Routes>
        <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
        <Route path="/cadastro" element={<PublicOnly><RegisterPage /></PublicOnly>} />
        <Route element={<Private><Layout /></Private>}>
          <Route index element={<DashboardPage />} />
          <Route path="treinos" element={<WorkoutsPage />} />
          <Route path="treinos/novo" element={<WorkoutFormPage />} />
          <Route path="treinos/:id" element={<WorkoutDetailPage />} />
          <Route path="treinos/:id/editar" element={<WorkoutFormPage />} />
          <Route path="cronograma" element={<SchedulePage />} />
          <Route path="refeicoes" element={<MealsPage />} />
          <Route path="calendario" element={<CalendarPage />} />
          <Route path="galeria" element={<GalleryPage />} />
          <Route path="calculadoras" element={<CalculatorsPage />} />
          <Route path="perfil" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
