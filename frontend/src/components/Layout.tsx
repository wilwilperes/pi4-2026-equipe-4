import { useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo-integrare.png';
import type { Funcao } from '../types';

function perfilLabel(funcoes: Funcao[]): string {
  return funcoes.includes('ADMIN') ? 'Administrador' : 'Atendente';
}

interface NavItem {
  label: string;
  to?: string;
  somenteAdmin?: boolean;
}

const NAV_GROUPS: { titulo: string; itens: NavItem[] }[] = [
  {
    titulo: 'Visão geral',
    itens: [{ to: '/dashboard', label: 'Painel financeiro' }],
  },
  {
    titulo: 'Operações',
    itens: [
      { to: '/registrar-servico', label: 'Registrar serviço' },
      { to: '/repasses-pendentes', label: 'Repasses pendentes' },
      { to: '/historico-servicos', label: 'Histórico de serviços' },
      { to: '/relatorio-periodo', label: 'Relatório por período' },
      { to: '/fechamento-diario', label: 'Fechamento diário' },
      { to: '/envio-relatorio', label: 'Envio de relatório por e-mail', somenteAdmin: true },
    ],
  },
  {
    titulo: 'Cadastros',
    itens: [
      { to: '/pacientes', label: 'Pacientes' },
      { to: '/dentistas', label: 'Cirurgião dentista' },
      { to: '/procedimentos', label: 'Procedimento' },
      { to: '/usuarios', label: 'Usuários', somenteAdmin: true },
    ],
  },
  {
    titulo: 'Sistema',
    itens: [
      { to: '/gerenciamento-dados', label: 'Gerenciamento de dados', somenteAdmin: true },
      { to: '/auditoria', label: 'Auditoria', somenteAdmin: true },
      { to: '/solicitacoes-lgpd', label: 'Solicitações LGPD', somenteAdmin: true },
    ],
  },
];

interface LayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
}

export default function Layout({ children, title, subtitle }: LayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuAberto, setMenuAberto] = useState(false);

  const tituloPagina =
    title ?? NAV_GROUPS.flatMap((g) => g.itens).find((i) => i.to === pathname)?.label ?? '';

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <div className="shell">
      <aside className={'side' + (menuAberto ? ' open' : '')} aria-label="Menu principal">
        <div className="side-brand">
          <img src={logo} alt="" className="side-logo" width={56} height={56} />
          <span className="side-brand-name">Centro Clínico Integrare</span>
        </div>

        <nav className="side-nav">
          {NAV_GROUPS.map((grupo) => (
            <div key={grupo.titulo} className="side-group">
              <div className="side-group-title">{grupo.titulo}</div>
              {grupo.itens
                .filter((item) => !item.somenteAdmin || user?.funcoes.includes('ADMIN'))
                .map((item) =>
                  item.to ? (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      onClick={() => setMenuAberto(false)}
                      className={({ isActive }) => 'side-item' + (isActive ? ' active' : '')}
                    >
                      {item.label}
                    </NavLink>
                  ) : (
                    <span key={item.label} className="side-item disabled" aria-disabled="true" title="Em breve">
                      {item.label}
                    </span>
                  ),
                )}
            </div>
          ))}
        </nav>
      </aside>

      {menuAberto && <div className="side-backdrop" onClick={() => setMenuAberto(false)} />}

      <div className="shell-content">
        <header className="hero">
          <button
            type="button"
            className="hero-menu"
            onClick={() => setMenuAberto(true)}
            aria-label="Abrir menu"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>

          <div className="hero-text">
            <h1 className="hero-title">{tituloPagina}</h1>
            {subtitle && <p className="hero-sub">{subtitle}</p>}
          </div>

          {user && (
            <div className="hero-actions">
              <span className="role-pill" title={user.nome}>
                <span className="role-dot" />
                {perfilLabel(user.funcoes)}
              </span>
              <button type="button" className="hero-logout" onClick={handleLogout}>
                <span>Sair</span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
                  <path d="M15 8l4 4-4 4M19 12H9" />
                </svg>
              </button>
            </div>
          )}
        </header>

        <main className="main">{children}</main>
      </div>
    </div>
  );
}
