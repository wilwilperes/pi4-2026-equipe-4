import { useState, type FormEvent } from 'react';
import Layout from '../components/Layout';
import { api, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { CreateUser, Funcao, Usuario } from '../types';

export default function CadastroUsuario() {
  const { user: usuarioAtual } = useAuth();
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [busca, setBusca] = useState('');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [funcao, setFuncao] = useState<Funcao | ''>('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);

    const payload: CreateUser = {
      nome: nome.trim(),
      email: email.trim(),
      senha,
      funcoes: funcao ? [funcao] : [],
    };

    setEnviando(true);
    try {
      const usuario = await api.post<Usuario>('/admin/create-user', payload);
      setUsuarios((anteriores) => [...anteriores, usuario].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
      setNome('');
      setEmail('');
      setSenha('');
      setFuncao('');
      setFormularioAberto(false);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : 'Não foi possível cadastrar o usuário.');
    } finally {
      setEnviando(false);
    }
  }

  async function handleDesativar(usuario: Usuario) {
    if (usuario.id === usuarioAtual?.id) {
      setErro('Não é possível desativar o usuário que está conectado.');
      return;
    }
    if (!window.confirm(`Deseja desativar o usuário ${usuario.nome}?`)) return;

    setErro(null);
    try {
      const usuarioAtualizado = await api.patch<Usuario>(`/admin/deactivate-user/${usuario.id}`);
      setUsuarios((anteriores) =>
        anteriores.map((item) => item.id === usuarioAtualizado.id ? usuarioAtualizado : item),
      );
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : 'Não foi possível desativar o usuário.');
    }
  }

  const usuariosFiltrados = usuarios.filter((usuario) =>
    `${usuario.nome} ${usuario.email}`.toLocaleLowerCase('pt-BR').includes(busca.toLocaleLowerCase('pt-BR')),
  );

  return (
    <Layout
      title={formularioAberto ? 'Cadastro de usuário' : 'Usuários'}
      subtitle={
        formularioAberto
          ? 'Preencha os dados abaixo para criar um novo usuário'
          : 'Lista de usuários cadastrados no sistema'
      }
    >
      {formularioAberto ? (
        <section className="create-user-page" aria-labelledby="create-user-title">
          <div className="create-user-heading">
            <div>
              <h2 id="create-user-title">Cadastro de usuário</h2>
              <p>Preencha os campos abaixo para criar um novo usuário.</p>
            </div>
            <button
              type="button"
              className="create-user-back"
              onClick={() => {
                setErro(null);
                setFormularioAberto(false);
              }}
              aria-label="Voltar à lista de usuários"
              title="Voltar à lista de usuários"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          </div>

          <form className="create-user-card" onSubmit={handleSubmit}>
            {erro && <div className="login-error" role="alert">{erro}</div>}

            <div className="field">
              <label htmlFor="usuario-nome">Nome</label>
              <input
                id="usuario-nome"
                type="text"
                autoComplete="name"
                placeholder="Digite o nome do usuário"
                required
                value={nome}
                onChange={(event) => setNome(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="usuario-email">E-mail</label>
              <input
                id="usuario-email"
                type="email"
                autoComplete="email"
                placeholder="Digite o e-mail do usuário"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="usuario-senha">
                Senha (mínimo 8 caracteres, com 1 letra maiúscula, 1 minúscula e 1 número)
              </label>
              <input
                id="usuario-senha"
                type="password"
                autoComplete="new-password"
                placeholder="Digite a senha do usuário"
                minLength={8}
                pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{8,}"
                title="Use pelo menos 8 caracteres, incluindo uma letra maiúscula, uma minúscula e um número."
                required
                value={senha}
                onChange={(event) => setSenha(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="usuario-funcao">Função</label>
              <select
                id="usuario-funcao"
                required
                value={funcao}
                onChange={(event) => {
                  const value = event.target.value;
                  setFuncao(value === 'ADMIN' || value === 'ATENDENTE' ? value : '');
                }}
              >
                <option value="">Selecione a função do usuário</option>
                <option value="ADMIN">Administrador</option>
                <option value="ATENDENTE">Atendente</option>
              </select>
            </div>

            <button type="submit" className="create-user-submit" disabled={enviando}>
              {enviando ? 'Cadastrando…' : 'Cadastrar usuário'}
            </button>
          </form>
        </section>
      ) : (
        <section className="users-page" aria-labelledby="users-title">
          <div className="users-toolbar">
            <h2 id="users-title">Usuários</h2>
            <button
              type="button"
              className="users-add-button"
              onClick={() => {
                setErro(null);
                setFormularioAberto(true);
              }}
            >
              <span aria-hidden="true">+</span> Cadastrar usuário
            </button>
          </div>

          <label className="users-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              type="search"
              aria-label="Buscar usuário"
              placeholder="Buscar usuário..."
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
          </label>

          {erro && (
            <div className="users-error">
              <div className="login-error" role="alert">{erro}</div>
            </div>
          )}

          {usuarios.length === 0 ? (
            <div className="users-empty">
              <div className="users-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M5 20v-1.5a7 7 0 0 1 14 0V20" />
                </svg>
              </div>
              <h3>Nenhum usuário para exibir</h3>
              <p>
                A lista dos usuários já cadastrados não está disponível no back-end.
                Usuários criados nesta sessão aparecerão aqui.
              </p>
              <button
                type="button"
                className="users-add-button"
                onClick={() => setFormularioAberto(true)}
              >
                <span aria-hidden="true">+</span> Cadastrar usuário
              </button>
            </div>
          ) : (
            <div className="users-list-card users-management-list">
              {usuariosFiltrados.map((usuario) => (
                <div className="users-list-row user-management-row" key={usuario.id}>
                  <div className="users-list-details">
                    <strong>{usuario.nome}</strong>
                  </div>
                  <div className="user-management-actions">
                    <span className={`users-role user-function-${usuario.funcoes.includes('ADMIN') ? 'admin' : 'attendant'}`}>
                      {usuario.funcoes.includes('ADMIN') ? 'Adm' : 'Recepção'}
                    </span>
                    {!usuario.ativo && <span className="users-role user-inactive">Desativado</span>}
                    <button
                      type="button"
                      className="user-action"
                      aria-label={`Editar ${usuario.nome} (indisponível)`}
                      title="Edição ainda não disponível no back-end"
                      disabled
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m14 5 5 5M4 20l4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="user-action"
                      aria-label={usuario.ativo ? `Desativar ${usuario.nome}` : `${usuario.nome} está desativado`}
                      title={usuario.ativo ? 'Desativar usuário' : 'Reativação ainda não disponível'}
                      disabled={!usuario.ativo || usuario.id === usuarioAtual?.id}
                      onClick={() => void handleDesativar(usuario)}
                    >
                      {usuario.ativo ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M12 3v9" />
                          <path d="M6.2 6.2a8 8 0 1 0 11.6 0" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              ))}
              {usuariosFiltrados.length === 0 && (
                <p className="users-no-results">Nenhum usuário encontrado para essa busca.</p>
              )}
            </div>
          )}
        </section>
      )}
    </Layout>
  );
}
