import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import ProfilePhoto from '../../components/ProfilePhoto';
import { PencilIcon, PlusIcon, PowerIcon, SearchIcon, TrashIcon, UserIcon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro, normalizarBusca } from '../../services/comum';
import {
  PROPRIA_CONTA,
  SEM_ROTA_REATIVAR,
  desativarUsuario,
  funcaoInfo,
  listarUsuarios,
} from '../../services/usuarios';
import type { Usuario } from '../../types';

export default function UsuariosLista() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [local, setLocal] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [paraDesativar, setParaDesativar] = useState<Usuario | null>(null);
  const [desativando, setDesativando] = useState(false);

  const buscar = useCallback(() => {
    listarUsuarios()
      .then((r) => {
        setUsuarios(r.usuarios);
        setLocal(r.local);
      })
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar os usuários.'))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(() => {
    buscar();
  }, [buscar]);

  function tentarNovamente() {
    setCarregando(true);
    setErro(null);
    buscar();
  }

  async function desativar() {
    if (!paraDesativar) return;
    setDesativando(true);
    try {
      await desativarUsuario(paraDesativar.id);
      setUsuarios((lista) => lista.map((u) => (u.id === paraDesativar.id ? { ...u, ativo: false } : u)));
      toast.sucesso(`Usuário “${paraDesativar.nome}” desativado com sucesso.`);
    } catch (e) {
      toast.erro(mensagemErro(e, 'desativar o usuário'));
    } finally {
      setDesativando(false);
      setParaDesativar(null);
    }
  }

  const visiveis = useMemo(() => {
    const termo = normalizarBusca(busca);
    return usuarios
      .filter((u) => !termo || normalizarBusca(`${u.nome} ${u.email}`).includes(termo))
      .sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [usuarios, busca]);

  const vazio = !carregando && !erro && usuarios.length === 0;

  return (
    <Layout title="Usuários" subtitle="Lista de usuários cadastrados no sistema">
      <div className="proc-page">
        <div className="proc-toolbar">
          <h2 className="proc-section-title">Usuários</h2>
          <Link to="/usuarios/novo" className="proc-btn">
            <PlusIcon className="proc-btn-icon" />
            Cadastrar usuário
          </Link>
        </div>

        <label className="proc-search">
          <SearchIcon className="proc-search-icon" />
          <span className="sr-only">Buscar usuários</span>
          <input
            type="search"
            placeholder="Buscar usuários…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            disabled={vazio}
          />
        </label>

        {local && !carregando && !erro && (
          <p className="proc-note" role="status">
            Lista provisória com os usuários da base inicial e os cadastrados nesta sessão, até a rota de listagem
            de usuários ficar disponível no servidor.
          </p>
        )}

        {erro && (
          <div className="proc-alert" role="alert">
            <span>{erro}</span>
            <button type="button" className="proc-link-btn" onClick={tentarNovamente}>
              Tentar novamente
            </button>
          </div>
        )}

        {carregando && (
          <ul className="proc-list" aria-busy="true" aria-label="Carregando usuários">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="proc-row proc-row-skeleton">
                <span className="skeleton-bar" />
              </li>
            ))}
          </ul>
        )}

        {vazio && (
          <section className="proc-empty">
            <span className="proc-empty-icon">
              <UserIcon />
            </span>
            <h3>Nenhum usuário cadastrado</h3>
            <p>Cadastre o primeiro usuário para começar a gerenciar os acessos ao sistema.</p>
            <Link to="/usuarios/novo" className="proc-btn">
              <PlusIcon className="proc-btn-icon" />
              Cadastrar usuário
            </Link>
          </section>
        )}

        {!carregando && !erro && usuarios.length > 0 && (
          <>
            {visiveis.length === 0 ? (
              <p className="proc-no-results">Nenhum usuário encontrado para “{busca.trim()}”.</p>
            ) : (
              <ul className="proc-list">
                {visiveis.map((u) => {
                  const funcao = funcaoInfo(u.funcoes[0]);
                  const souEu = u.id === user?.id;
                  return (
                    <li key={u.id}>
                      <div
                        className={'proc-row' + (u.ativo ? '' : ' inativo')}
                        role="link"
                        tabIndex={0}
                        onClick={() => navigate(`/usuarios/${u.id}`)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') navigate(`/usuarios/${u.id}`);
                        }}
                        aria-label={`${u.nome}, ${funcao.label}${u.ativo ? '' : ' (desativado)'} — ver detalhes`}
                      >
                        <div className="profile-list-primary">
                          <ProfilePhoto nome={u.nome} fotoUrl={u.fotoUrl} className="profile-photo-list" />
                          <span className="proc-row-name">
                            {u.nome}
                            {souEu && <span className="user-you"> (você)</span>}
                          </span>
                        </div>
                        <div className="proc-row-end">
                          <span className={'badge-role' + (u.funcoes.includes('ADMIN') ? ' adm' : '')}>
                            {funcao.sigla}
                          </span>
                          {!u.ativo && <span className="badge-off">Desativado</span>}
                          <div className="proc-row-actions">
                            <IconButton label={`Editar ${u.nome}`} onClick={() => navigate(`/usuarios/${u.id}?editar=1`)}>
                              <PencilIcon />
                            </IconButton>
                            {u.ativo ? (
                              <IconButton
                                label={`Desativar ${u.nome}`}
                                onClick={() => setParaDesativar(u)}
                                indisponivel={souEu ? PROPRIA_CONTA : undefined}
                              >
                                <TrashIcon />
                              </IconButton>
                            ) : (
                              <IconButton label="Reativar" indisponivel={SEM_ROTA_REATIVAR}>
                                <PowerIcon />
                              </IconButton>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        aberto={paraDesativar !== null}
        titulo="Desativar usuário?"
        confirmarLabel="Sim, desativar"
        processandoLabel="Desativando…"
        processando={desativando}
        onConfirmar={desativar}
        onCancelar={() => setParaDesativar(null)}
      >
        <p>
          <b>{paraDesativar?.nome}</b> perderá o acesso ao sistema e não poderá mais fazer login.
        </p>
        <p>O histórico de ações registradas por esse usuário será mantido.</p>
      </ConfirmDialog>
    </Layout>
  );
}
