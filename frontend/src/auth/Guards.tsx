import { Navigate, Outlet } from 'react-router-dom';
import { Role } from '../api/types';
import { Button, Card, Loader } from '../components/ui';
import { HOME, useAuth } from './AuthContext';

function Offline() {
  const { reload } = useAuth();
  return (
    <main className="offline">
      <Card title="Server bilan aloqa yo'q">
        <p>Hisobingizdan chiqmadingiz. Internetni tekshirib, qayta urinib ko'ring.</p>
        <Button onClick={reload}>Qayta urinish</Button>
      </Card>
    </main>
  );
}

export function RequireRole({ role }: { role: Role }) {
  const { user, loading, offline } = useAuth();
  if (loading) return <Loader />;
  if (offline) return <Offline />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={HOME[user.role]} replace />;
  return <Outlet />;
}

export function GuestOnly() {
  const { user, loading, offline } = useAuth();
  if (loading) return <Loader />;
  if (offline) return <Offline />;
  if (user) return <Navigate to={HOME[user.role]} replace />;
  return <Outlet />;
}
