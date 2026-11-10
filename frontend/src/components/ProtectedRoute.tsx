import { useEffect, type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MENSAGEM_ACESSO_NEGADO } from '../services/api';

function AcessoNegado() {
  const toast = useToast();

  useEffect(() => {
    toast.erro(MENSAGEM_ACESSO_NEGADO);
  }, [toast]);

  return <Navigate to="/dashboard" replace />;
}

export default function ProtectedRoute({ children, somenteAdmin = false }: { children: ReactNode; somenteAdmin?: boolean }) {
  const { user, carregando } = useAuth();

  if (carregando) {
    return null;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (somenteAdmin && !user.funcoes.includes('ADMIN')) {
    return <AcessoNegado />;
  }

  return <>{children}</>;
}
