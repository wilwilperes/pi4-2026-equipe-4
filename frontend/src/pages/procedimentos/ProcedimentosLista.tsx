import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import { PencilIcon, PlusIcon, PowerIcon, SearchIcon, ToothIcon, TrashIcon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro, normalizarBusca } from '../../services/comum';
import { excluirProcedimento, listarProcedimentos } from '../../services/procedimentos';
import type { Procedimento } from '../../types';

const SEM_ROTA_REATIVAR = 'Aguardando rota de reativação no backend';

export default function ProcedimentosLista() {
  const { user } = useAuth();
  const isAdmin = user?.funcoes.includes('ADMIN') ?? false;
  const navigate = useNavigate();
  const toast = useToast();

  const [paraExcluir, setParaExcluir] = useState<Procedimento | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState('');

  const buscar = useCallback(() => {
    listarProcedimentos()
      .then(setProcedimentos)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar os procedimentos.'))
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

  async function excluir() {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await excluirProcedimento(paraExcluir.id);
      setProcedimentos((lista) => lista.filter((p) => p.id !== paraExcluir.id));
      toast.sucesso(`Procedimento “${paraExcluir.nome}” excluído com sucesso.`);
    } catch (e) {
      toast.erro(mensagemErro(e, 'excluir o procedimento'));
    } finally {
      setExcluindo(false);
      setParaExcluir(null);
    }
  }

  const visiveis = useMemo(() => {
    const termo = normalizarBusca(busca);
    return procedimentos
      .filter((p) => !termo || normalizarBusca(p.nome).includes(termo))
      .sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [procedimentos, busca]);

  const vazio = !carregando && !erro && procedimentos.length === 0;

  return (
    <Layout
      title="Procedimentos da clínica"
      subtitle="Gerencie os serviços oferecidos pela clínica e edite suas configurações"
    >
      <div className="proc-page">
        <div className="proc-toolbar">
          <h2 className="proc-section-title">Procedimentos</h2>
          {isAdmin && (
            <Link to="/procedimentos/novo" className="proc-btn">
              <PlusIcon className="proc-btn-icon" />
              Cadastrar procedimento
            </Link>
          )}
        </div>

        <label className="proc-search">
          <SearchIcon className="proc-search-icon" />
          <span className="sr-only">Buscar procedimento</span>
          <input
            type="search"
            placeholder="Buscar procedimento…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            disabled={vazio}
          />
        </label>

        {erro && (
          <div className="proc-alert" role="alert">
            <span>{erro}</span>
            <button type="button" className="proc-link-btn" onClick={tentarNovamente}>
              Tentar novamente
            </button>
          </div>
        )}

        {carregando && (
          <ul className="proc-list" aria-busy="true" aria-label="Carregando procedimentos">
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
              <ToothIcon />
            </span>
            <h3>Nenhum procedimento cadastrado</h3>
            <p>Cadastre o primeiro procedimento para começar a gerenciar os serviços oferecidos pela clínica.</p>
            {isAdmin && (
              <Link to="/procedimentos/novo" className="proc-btn">
                <PlusIcon className="proc-btn-icon" />
                Cadastrar procedimento
              </Link>
            )}
          </section>
        )}

        {!carregando && !erro && procedimentos.length > 0 && (
          <>
            {visiveis.length === 0 ? (
              <p className="proc-no-results">Nenhum procedimento encontrado para “{busca.trim()}”.</p>
            ) : (
              <ul className="proc-list">
                {visiveis.map((p) => (
                  <li key={p.id}>
                    <div
                      className={'proc-row' + (p.ativo ? '' : ' inativo')}
                      role="link"
                      tabIndex={0}
                      onClick={() => navigate(`/procedimentos/${p.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') navigate(`/procedimentos/${p.id}`);
                      }}
                      aria-label={`${p.nome}${p.ativo ? '' : ' (desativado)'} — ver detalhes`}
                    >
                      <span className="proc-row-name">{p.nome}</span>
                      <div className="proc-row-end">
                        {!p.ativo && <span className="badge-off">Desativado</span>}
                        {isAdmin && (
                          <div className="proc-row-actions">
                            <IconButton
                              label={`Editar ${p.nome}`}
                              onClick={() => navigate(`/procedimentos/${p.id}?editar=1`)}
                            >
                              <PencilIcon />
                            </IconButton>
                            {p.ativo ? (
                              <IconButton label={`Excluir ${p.nome}`} variante="perigo" onClick={() => setParaExcluir(p)}>
                                <TrashIcon />
                              </IconButton>
                            ) : (
                              <IconButton label="Reativar" variante="sucesso" indisponivel={SEM_ROTA_REATIVAR}>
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
            )}
          </>
        )}
      </div>

      <ConfirmDialog
        aberto={paraExcluir !== null}
        titulo="Excluir procedimento?"
        confirmarLabel="Sim, excluir"
        processando={excluindo}
        onConfirmar={excluir}
        onCancelar={() => setParaExcluir(null)}
      >
        <p>
          O procedimento <b>{paraExcluir?.nome}</b> deixará de aparecer para novos registros de serviço.
        </p>
        <p>Os atendimentos já registrados com ele não serão alterados.</p>
      </ConfirmDialog>
    </Layout>
  );
}
