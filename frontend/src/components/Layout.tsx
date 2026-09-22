import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const FUNCAO_LABEL: Record<string, string> = {
  ADMIN: 'Administrador',
  ATENDENTE: 'Atendente',
  MEDICO: 'Médico',
};

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Painel financeiro' },
  { to: '/registrar-servico', label: 'Registrar serviço' },
  { to: '/repasses-pendentes', label: 'Repasses pendentes' },
  { to: '/historico-servicos', label: 'Histórico de serviços' },
];

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="badge">
            <div className="badge-inner">cci</div>
          </div>
          <div>
            <div className="brand-name">Integrare Crateús</div>
            <div className="brand-sub">Gestão financeira</div>
          </div>
          <div className="topbar-spacer" />
          {user && (
            <div className="user-chip">
              <span>{user.nome}</span>
              <span className="role-pill">{FUNCAO_LABEL[user.funcao] ?? user.funcao}</span>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Sair
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="layout">
        <nav className="sidebar">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}
            >
              <span className="nav-dot" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <main className="main">{children}</main>
      </div>
    </div>
  );
}
