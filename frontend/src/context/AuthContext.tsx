import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { login as loginApi } from '../services/api';
import type { Funcao, Usuario } from '../types';

interface AuthContextValue {
  user: Usuario | null;
  token: string | null;
  error: string | null;
  login: (email: string, senha: string) => Promise<boolean>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function login(email: string, senha: string): Promise<boolean> {
    try {
      setError(null);

      const response = await loginApi(email, senha);

      const funcao: Funcao = response.user.funcoes[0];

      const usuario: Usuario = {
        id: response.user.id,
        nome: response.user.nome,
        email: response.user.email,
        senha: '',
        funcao,
        ativo: response.user.ativo,
      };

      setToken(response.token);
      setUser(usuario);

      return true;
    } catch (err) {
      setToken(null);
      setUser(null);

      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('E-mail ou senha inválidos.');
      }

      return false;
    }
  }

  function logout() {
    setUser(null);
    setToken(null);
    setError(null);
  }

  const value = useMemo(
    () => ({
      user,
      token,
      error,
      login,
      logout,
    }),
    [user, token, error],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return ctx;
}
