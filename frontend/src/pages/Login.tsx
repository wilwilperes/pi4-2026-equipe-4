import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo-integrare.png';

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="2" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
      <circle cx="12" cy="15.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

export default function Login() {
  const { user, carregando, login, error } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const aviso = (location.state as { aviso?: string } | null)?.aviso ?? null;
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setEnviando(true);
    const ok = await login(email, senha);
    setEnviando(false);
    if (ok) {
      navigate('/dashboard');
    }
  }

  if (!carregando && user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <main className="login-screen">
      <section className="login-card" aria-labelledby="login-title">
        <header className="login-brand">
          <img src={logo} alt="" className="login-logo" width={180} height={180} />
          <h1 id="login-title" className="login-title">
            Centro Clínico Integrare
          </h1>
        </header>

        <form className="login-form" onSubmit={handleSubmit}>
          {aviso && !error && (
            <div className="login-success" role="status">
              {aviso}
            </div>
          )}

          {error && (
            <div className="login-error" role="alert">
              {error}
            </div>
          )}

          <div className="login-field">
            <label htmlFor="email">Email</label>
            <div className="login-input">
              <span className="login-input-icon">
                <UserIcon />
              </span>
              <input
                id="email"
                type="email"
                placeholder="Digite seu email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="login-field">
            <label htmlFor="senha">Senha</label>
            <div className="login-input">
              <span className="login-input-icon">
                <LockIcon />
              </span>
              <input
                id="senha"
                type={mostrarSenha ? 'text' : 'password'}
                placeholder="*****"
                autoComplete="current-password"
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
              <button
                type="button"
                className="login-toggle"
                onClick={() => setMostrarSenha((v) => !v)}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={mostrarSenha}
              >
                <EyeIcon off={mostrarSenha} />
              </button>
            </div>
          </div>

          <button type="submit" className="login-submit" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>

          <Link to="/recuperar-senha" className="login-forgot">
            Esqueci minha senha
          </Link>
        </form>

        {import.meta.env.DEV && (
          <p className="login-hint">
            Login de teste (seed): <b>admin@integrare.com.br</b> / <b>teste@123</b>
          </p>
        )}
      </section>
    </main>
  );
}
