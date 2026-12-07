import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError, MENSAGEM_SESSAO_EXPIRADA, setUnauthorizedHandler, tokenStorage } from '../services/api';
import type { LoginResponse, Usuario } from '../types';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: Usuario | null;
  carregando: boolean;
  error: string | null;
  login: (email: string, senha: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(() => tokenStorage.get() !== null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const encerrarSessao = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    setError(null);
  }, []);

  const logout = useCallback(() => {
    if (tokenStorage.get()) {
      api.post<null>('/logout').catch(() => undefined);
    }
    encerrarSessao();
  }, [encerrarSessao]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      encerrarSessao();
      toast.erro(MENSAGEM_SESSAO_EXPIRADA);
    });
    return () => setUnauthorizedHandler(null);
  }, [encerrarSessao, toast]);

  useEffect(() => {
    if (!tokenStorage.get()) return;

    api
      .get<Usuario>('/auth/me')
      .then(setUser)
      .catch(() => {
        tokenStorage.clear();
        setUser(null);
      })
      .finally(() => setCarregando(false));
  }, []);

  const login = useCallback(async (email: string, senha: string): Promise<boolean> => {
    setError(null);
    try {
      const { token, user } = await api.post<LoginResponse>('/login', { email: email.trim(), senha });
      tokenStorage.set(token);
      setUser(user);
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Não foi possível entrar. Tente novamente.');
      setUser(null);
      return false;
    }
  }, []);

  const value = useMemo(
    () => ({ user, carregando, error, login, logout }),
    [user, carregando, error, login, logout],
  );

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
