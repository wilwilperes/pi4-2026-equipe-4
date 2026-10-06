import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');

  async function handleSubmit(e: FormEvent) {
  e.preventDefault();

  const ok = await login(email, senha);

  if (ok) {
    navigate('/dashboard');
  }
}

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="badge">
          <div className="badge-inner">cci</div>
        </div>
        <h1 className="login-title">Integrare Crateús</h1>
        <p className="login-sub">Gestão financeira · Centro Clínico Integrare</p>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="senha">Senha</label>
            <input
              id="senha"
              type="password"
              autoComplete="current-password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            Entrar
          </button>
        </form>

        <p className="login-hint">
          Login de teste (dados mockados): <b>admin@integrare.com</b> / <b>integrare123</b>
        </p>
      </div>
    </div>
  );
}
