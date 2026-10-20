import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, somenteAdmin = false }: { children: ReactNode; somenteAdmin?: boolean }) {
  const { user, carregando } = useAuth();

  if (carregando) {
    return null;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (somenteAdmin && !user.funcoes.includes('ADMIN')) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
