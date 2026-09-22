import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { MOCK_USUARIOS } from '../data/mockData';
import type { Usuario } from '../types';

interface AuthContextValue {
  user: Usuario | null;
  error: string | null;
  login: (email: string, senha: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [error, setError] = useState<string | null>(null);

  function login(email: string, senha: string): boolean {
    const found = MOCK_USUARIOS.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
    );

    // RF001 - FA01: mensagem genérica, sem indicar qual campo está incorreto.
    if (!found || found.senha !== senha) {
      setError('E-mail ou senha inválidos.');
      setUser(null);
      return false;
    }

    // RF001 - FA02: usuário inativo não pode acessar o sistema.
    if (!found.ativo) {
      setError('Usuário sem acesso ao sistema.');
      setUser(null);
      return false;
    }

    setError(null);
    setUser(found);
    return true;
  }

  function logout() {
    setUser(null);
    setError(null);
  }

  const value = useMemo(() => ({ user, error, login, logout }), [user, error]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
