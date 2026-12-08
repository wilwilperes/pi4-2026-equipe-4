import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import IconButton from '../../components/IconButton';
import Layout from '../../components/Layout';
import { PencilIcon, PlusIcon, PowerIcon, SearchIcon, UserIcon, UserOffIcon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro, normalizarBusca } from '../../services/comum';
import { alterarStatusDentista, listarDentistas } from '../../services/dentistas';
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
  const [paraAlterar, setParaAlterar] = useState<Profissional | null>(null);
  const [alterandoStatus, setAlterandoStatus] = useState(false);

  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function buscar() {
      setCarregando(true);
      setErro(null);
      try {
        const lista = await listarDentistas();
        if (ativo) setDentistas(lista);
      } catch (e) {
        if (ativo) setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar os dentistas.');
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void buscar();

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  async function alterarStatus() {
    if (!paraAlterar) return;
    const dentista = paraAlterar;
    const ativar = !dentista.ativo;
    setAlterandoStatus(true);

    try {
      const { ativo } = await alterarStatusDentista(dentista.id, ativar);
      setDentistas((lista) => lista.map((d) => (d.id === dentista.id ? { ...d, ativo } : d)));
      toast.sucesso(ativo ? `Dentista “${dentista.nome}” reativado.` : `Dentista “${dentista.nome}” desativado.`);
    } catch (e) {
      toast.erro(mensagemErro(e, ativar ? 'reativar o dentista' : 'desativar o dentista'));
    } finally {
      setAlterandoStatus(false);
      setParaAlterar(null);
    }
  }

  const visiveis = useMemo(() => {
    const termo = normalizarBusca(busca);

    return dentistas
      .filter((dentista) =>
        !termo ||
        normalizarBusca(
          `${dentista.nome} ${dentista.cro} ${dentista.email ?? ''} ${dentista.especialidade.join(' ')}`,
        ).includes(termo),
      )
      .sort(
        (a, b) =>
          Number(b.ativo) - Number(a.ativo) ||
          a.nome.localeCompare(b.nome, 'pt-BR'),
      );
  }, [dentistas, busca]);

  const vazio = !carregando && !erro && dentistas.length === 0;

  return (
    <Layout
      title="Cirurgiões Dentistas"
      subtitle="Lista de dentistas cadastrados no sistema"
    >
      <div className="proc-page dentistas-lista">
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
            placeholder="Buscar dentista…"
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
              onClick={() => setTentativa((n) => n + 1)}
            >
              Tentar novamente
            </button>
          </div>
        )}

        {carregando && (
          <ul
            className="proc-list"
            aria-busy="true"
            aria-label="Carregando dentistas"
          >
            {[0, 1, 2].map((item) => (
              <li key={item} className="proc-row proc-row-skeleton">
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
            <h3>Nenhum dentista cadastrado</h3>
            <p>
              Cadastre o primeiro dentista para começar a gerenciar os
              profissionais da clínica.
            </p>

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
            <p className="proc-no-results">
              Nenhum dentista encontrado para "{busca.trim()}".
            </p>
          ) : (
            <ul className="proc-list">
              {visiveis.map((dentista) => (
                <li key={dentista.id}>
                  <div
                    className={'proc-row' + (dentista.ativo ? '' : ' inativo')}
                    role="link"
                    tabIndex={0}
                    onClick={() => navigate(`/dentistas/${dentista.id}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        navigate(`/dentistas/${dentista.id}`);
                      }
                    }}
                    aria-label={`${dentista.nome}${dentista.ativo ? '' : ' (desativado)'} — ver detalhes`}
                  >
                    <span className="proc-row-name">{dentista.nome}</span>

                    <div className="proc-row-end">
                      {!dentista.ativo && <span className="badge-off">Desativado</span>}
                      {isAdmin && (
                        <div className="proc-row-actions">
                          <IconButton
                            label={`Editar ${dentista.nome}`}
                            indisponivel={dentista.ativo ? undefined : 'Reative o dentista para editar'}
                            onClick={() => navigate(`/dentistas/${dentista.id}?editar=1`)}
                          >
                            <PencilIcon />
                          </IconButton>
                          <IconButton
                            label={dentista.ativo ? `Desativar ${dentista.nome}` : `Reativar ${dentista.nome}`}
                            variante={dentista.ativo ? 'perigo' : 'sucesso'}
                            onClick={() => setParaAlterar(dentista)}
                          >
                            {dentista.ativo ? <UserOffIcon /> : <PowerIcon />}
                          </IconButton>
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
        aberto={paraAlterar !== null}
        titulo={paraAlterar?.ativo ? 'Desativar dentista?' : 'Reativar dentista?'}
        confirmarLabel={paraAlterar?.ativo ? 'Sim, desativar' : 'Sim, reativar'}
        processando={alterandoStatus}
        processandoLabel={paraAlterar?.ativo ? 'Desativando…' : 'Reativando…'}
        tipo="aviso"
        onConfirmar={alterarStatus}
        onCancelar={() => setParaAlterar(null)}
      >
        {paraAlterar?.ativo ? (
          <>
            <p>
              <b>{paraAlterar.nome}</b> deixará de aparecer para novos registros de serviço.
            </p>
            <p>Os serviços e repasses já registrados não serão alterados.</p>
          </>
        ) : (
          <p>
            <b>{paraAlterar?.nome}</b> voltará a aparecer para novos registros de serviço.
          </p>
        )}
      </ConfirmDialog>
    </Layout>
  );
}
