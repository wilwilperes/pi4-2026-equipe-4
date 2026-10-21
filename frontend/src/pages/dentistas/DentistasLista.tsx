import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import ConfirmDialog from '../../components/ConfirmDialog';
import { PencilIcon, PlusIcon, PowerIcon, SearchIcon, UserIcon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro, normalizarBusca } from '../../services/comum';
import { AVISO_DENTISTAS_LOCAL, desativarDentista, listarDentistas } from '../../services/dentistas';
import type { Profissional } from '../../types';

export default function DentistasLista() {
  const { user } = useAuth();
  const isAdmin = user?.funcoes.includes('ADMIN') ?? false;
  const navigate = useNavigate();
  const toast = useToast();
  const [dentistas, setDentistas] = useState<Profissional[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [desativandoId, setDesativandoId] = useState<string | null>(null);
  const [paraDesativar, setParaDesativar] = useState<Profissional | null>(null);

  const buscar = useCallback(() => {
    listarDentistas()
      .then(setDentistas)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar os dentistas.'))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(() => {
    buscar();
  }, [buscar]);

  async function desativar() {
    if (!paraDesativar) return;
    const dentista = paraDesativar;
    setDesativandoId(dentista.id);
    try {
      const atualizado = await desativarDentista(dentista.id);
      setDentistas((lista) => lista.map((item) => item.id === atualizado.id ? atualizado : item));
      toast.sucesso(`Dentista “${dentista.nome}” desativado neste navegador.`);
    } catch (e) {
      toast.erro(mensagemErro(e, 'desativar o dentista'));
    } finally {
      setDesativandoId(null);
      setParaDesativar(null);
    }
  }

  const visiveis = useMemo(() => {
    const termo = normalizarBusca(busca);
    return dentistas
      .filter((dentista) => !termo || normalizarBusca(`${dentista.nome} ${dentista.cro} ${dentista.email}`).includes(termo))
      .sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [dentistas, busca]);

  const vazio = !carregando && !erro && dentistas.length === 0;

  return (
    <Layout title="Cirurgiões Dentistas" subtitle="Lista de dentistas cadastrados no sistema">
      <div className="proc-page dentist-page">
        <p className="dentist-local-notice" role="status">{AVISO_DENTISTAS_LOCAL}</p>
        <div className="proc-toolbar">
          <h2 className="proc-section-title">Dentistas</h2>
          {isAdmin && (
            <Link to="/dentistas/novo" className="proc-btn">
              <PlusIcon className="proc-btn-icon" />
              Cadastrar dentista
            </Link>
          )}
        </div>

        <label className="proc-search">
          <SearchIcon className="proc-search-icon" />
          <span className="sr-only">Buscar dentista</span>
          <input
            type="search"
            placeholder="Buscar dentista..."
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            disabled={vazio}
          />
        </label>

        {erro && (
          <div className="proc-alert" role="alert">
            <span>{erro}</span>
            <button
              type="button"
              className="proc-link-btn"
              onClick={() => {
                setErro(null);
                setCarregando(true);
                buscar();
              }}
            >
              Tentar novamente
            </button>
          </div>
        )}

        {carregando && (
          <ul className="proc-list" aria-busy="true" aria-label="Carregando dentistas">
            {[0, 1, 2].map((item) => (
              <li key={item} className="proc-row proc-row-skeleton"><span className="skeleton-bar" /></li>
            ))}
          </ul>
        )}

        {vazio && (
          <section className="proc-empty">
            <span className="proc-empty-icon"><UserIcon /></span>
            <h3>Nenhum dentista cadastrado</h3>
            <p>Cadastre o primeiro dentista para começar a gerenciar os profissionais da clínica.</p>
            {isAdmin && (
              <Link to="/dentistas/novo" className="proc-btn">
                <PlusIcon className="proc-btn-icon" />
                Cadastrar dentista
              </Link>
            )}
          </section>
        )}

        {!carregando && !erro && dentistas.length > 0 && (
          visiveis.length === 0 ? (
            <p className="proc-no-results">Nenhum dentista encontrado para “{busca.trim()}”.</p>
          ) : (
            <ul className="proc-list dentist-list">
              {visiveis.map((dentista) => (
                <li key={dentista.id}>
                  <div
                    className={'proc-row' + (dentista.ativo ? '' : ' inativo')}
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/dentistas/${dentista.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') navigate(`/dentistas/${dentista.id}`);
                    }}
                    aria-label={`${dentista.nome}${dentista.ativo ? '' : ' (desativado)'} — ver detalhes`}
                  >
                    <div className="dentist-row-info">
                      <span className="proc-row-name">{dentista.nome}</span>
                      <span>{dentista.especialidade || dentista.cro}</span>
                    </div>
                    <div className="proc-row-end">
                      {!dentista.ativo && <span className="badge-off">Desativado</span>}
                      {isAdmin && (
                        <div className="proc-row-actions">
                          <IconButton
                            label={`Editar ${dentista.nome}`}
                            onClick={() => navigate(`/dentistas/${dentista.id}?editar=1`)}
                          >
                            <PencilIcon />
                          </IconButton>
                          {dentista.ativo && (
                            <IconButton
                              label={`Desativar ${dentista.nome}`}
                              onClick={() => setParaDesativar(dentista)}
                              indisponivel={desativandoId === dentista.id ? 'Desativando' : undefined}
                            >
                              <PowerIcon />
                            </IconButton>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        )}
      </div>
      <ConfirmDialog
        aberto={paraDesativar !== null}
        titulo="Desativar dentista?"
        confirmarLabel="Desativar"
        processandoLabel="Desativando…"
        processando={desativandoId !== null}
        tipo="aviso"
        onConfirmar={desativar}
        onCancelar={() => setParaDesativar(null)}
      >
        <p>Tem certeza que deseja desativar o dentista <b>{paraDesativar?.nome}</b>?</p>
        <p>A ação poderá ser revertida.</p>
      </ConfirmDialog>
    </Layout>
  );
}
