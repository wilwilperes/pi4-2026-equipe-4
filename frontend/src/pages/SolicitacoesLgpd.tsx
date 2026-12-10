import { useEffect, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import { LinhaErro, LinhasCarregando, LinhaVazia } from '../components/EstadosTela';
import { SearchIcon } from '../components/icons';
import Layout from '../components/Layout';
import { useToast } from '../context/ToastContext';
import {
  buscarTitularLgpd,
  concluirSolicitacaoLgpd,
  indeferirSolicitacaoLgpd,
  listarSolicitacoesLgpd,
  type SolicitacaoLgpd,
  type StatusSolicitacaoLgpd,
  type TitularLgpd,
} from '../services/lgpd';
import { mensagemErro } from '../services/comum';

const ROTULOS_TIPO = {
  EXPORTACAO: 'Exportação de dados',
  CORRECAO: 'Correção',
  ELIMINACAO: 'Eliminação',
  ANONIMIZACAO: 'Anonimização',
} as const;

const ROTULOS_TITULAR = {
  PACIENTE: 'Paciente',
  PROFISSIONAL: 'Profissional',
  USUARIO: 'Usuário',
} as const;

const ROTULOS_STATUS = {
  PENDENTE: 'Pendente',
  CONCLUIDA: 'Concluída',
  INDEFERIDA: 'Indeferida',
} as const;

type AcaoSolicitacao = 'concluir' | 'indeferir';

function dataHoraBr(data: string): string {
  return new Date(data).toLocaleString('pt-BR');
}

export default function SolicitacoesLgpd() {
  const toast = useToast();
  const [filtroStatus, setFiltroStatus] = useState<'' | StatusSolicitacaoLgpd>('');
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoLgpd[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [acaoPendente, setAcaoPendente] = useState<{ solicitacao: SolicitacaoLgpd; acao: AcaoSolicitacao } | null>(null);
  const [processandoAcao, setProcessandoAcao] = useState(false);
  const [solicitacaoDetalhada, setSolicitacaoDetalhada] = useState<SolicitacaoLgpd | null>(null);
  const [titular, setTitular] = useState<TitularLgpd | null>(null);
  const [carregandoTitular, setCarregandoTitular] = useState(false);
  const [erroTitular, setErroTitular] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro(null);
      try {
        const resultado = await listarSolicitacoesLgpd(filtroStatus || undefined);
        if (ativo) setSolicitacoes(resultado);
      } catch (e) {
        if (ativo) {
          setSolicitacoes([]);
          setErro(mensagemErro(e, 'carregar as solicitações LGPD'));
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();
    return () => {
      ativo = false;
    };
  }, [filtroStatus, tentativa]);

  async function verTitular(solicitacao: SolicitacaoLgpd) {
    setSolicitacaoDetalhada(solicitacao);
    setTitular(null);
    setErroTitular(null);
    setCarregandoTitular(true);
    try {
      const resultado = await buscarTitularLgpd(solicitacao.tipoTitular, solicitacao.titularId);
      setTitular(resultado);
    } catch (e) {
      setErroTitular(mensagemErro(e, 'consultar os dados do titular'));
    } finally {
      setCarregandoTitular(false);
    }
  }

  async function confirmarAcao() {
    if (!acaoPendente) return;
    const { solicitacao, acao } = acaoPendente;
    setProcessandoAcao(true);
    try {
      const atualizada = acao === 'concluir'
        ? await concluirSolicitacaoLgpd(solicitacao.id)
        : await indeferirSolicitacaoLgpd(solicitacao.id);
      setSolicitacoes((atuais) =>
        filtroStatus === 'PENDENTE'
          ? atuais.filter((item) => item.id !== atualizada.id)
          : atuais.map((item) => item.id === atualizada.id ? atualizada : item),
      );
      if (solicitacaoDetalhada?.id === atualizada.id) setSolicitacaoDetalhada(atualizada);
      toast.sucesso(acao === 'concluir' ? 'Solicitação LGPD concluída.' : 'Solicitação LGPD indeferida.');
      setAcaoPendente(null);
    } catch (e) {
      toast.erro(mensagemErro(e, acao === 'concluir' ? 'concluir a solicitação' : 'indeferir a solicitação'));
    } finally {
      setProcessandoAcao(false);
    }
  }

  return (
    <Layout title="Solicitações LGPD" subtitle="Gerencie as solicitações dos titulares de dados pessoais">
      <div className="report-page">
        <section className="report-filter-card lgpd-filter-card" aria-labelledby="lgpd-filtros-titulo">
          <h2 id="lgpd-filtros-titulo">Solicitações</h2>
          <label className="report-field" htmlFor="lgpd-filtro-status">
            <span>Filtrar por status</span>
            <select
              id="lgpd-filtro-status"
              value={filtroStatus}
              onChange={(event) => {
                const valor = event.target.value;
                if (valor === '' || valor === 'PENDENTE' || valor === 'CONCLUIDA' || valor === 'INDEFERIDA') {
                  setFiltroStatus(valor);
                }
              }}
            >
              <option value="">Todos os status</option>
              <option value="PENDENTE">Pendente</option>
              <option value="CONCLUIDA">Concluída</option>
              <option value="INDEFERIDA">Indeferida</option>
            </select>
          </label>
        </section>

        <div className="report-table-wrap">
          <table className="report-table" aria-busy={carregando}>
            <thead>
              <tr>
                <th>Solicitada em</th>
                <th>Titular</th>
                <th>Solicitação</th>
                <th>Status</th>
                <th>Resultado</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {carregando && <LinhasCarregando colunas={6} />}
              {!carregando && !erro && solicitacoes.map((solicitacao) => (
                <tr key={solicitacao.id}>
                  <td>{dataHoraBr(solicitacao.criadoEm)}</td>
                  <td>
                    <div>{ROTULOS_TITULAR[solicitacao.tipoTitular]}</div>
                    <button type="button" className="lgpd-link" onClick={() => void verTitular(solicitacao)}>
                      Ver dados do titular
                    </button>
                  </td>
                  <td>{ROTULOS_TIPO[solicitacao.tipo]}</td>
                  <td>
                    <span className={`report-status ${solicitacao.status.toLowerCase()}`}>
                      {ROTULOS_STATUS[solicitacao.status]}
                    </span>
                  </td>
                  <td>{solicitacao.resultado ? 'Disponível' : '—'}</td>
                  <td>
                    {solicitacao.status === 'PENDENTE' ? (
                      <div className="lgpd-acoes">
                        <button
                          type="button"
                          className="btn-warning"
                          onClick={() => setAcaoPendente({ solicitacao, acao: 'concluir' })}
                        >
                          Concluir
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setAcaoPendente({ solicitacao, acao: 'indeferir' })}
                        >
                          Indeferir
                        </button>
                      </div>
                    ) : '—'}
                  </td>
                </tr>
              ))}
              {!carregando && !erro && solicitacoes.length === 0 && (
                <LinhaVazia
                  colunas={6}
                  icone={<SearchIcon />}
                  titulo="Nenhuma solicitação encontrada"
                  descricao="Solicitações recebidas aparecerão nesta lista."
                />
              )}
              {!carregando && erro && (
                <LinhaErro
                  colunas={6}
                  titulo="Não foi possível carregar as solicitações"
                  mensagem={erro}
                  onTentarNovamente={() => setTentativa((valor) => valor + 1)}
                />
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        aberto={acaoPendente !== null}
        titulo={acaoPendente?.acao === 'concluir' ? 'Concluir solicitação LGPD?' : 'Indeferir solicitação LGPD?'}
        confirmarLabel={acaoPendente?.acao === 'concluir' ? 'Sim, concluir' : 'Sim, indeferir'}
        processando={processandoAcao}
        processandoLabel="Processando…"
        tipo="aviso"
        onConfirmar={() => void confirmarAcao()}
        onCancelar={() => setAcaoPendente(null)}
      >
        {acaoPendente?.acao === 'concluir' ? (
          <p>
            A ação <b>{ROTULOS_TIPO[acaoPendente.solicitacao.tipo]}</b> será executada.
            Solicitações de eliminação ou anonimização podem alterar permanentemente os dados do titular.
          </p>
        ) : (
          <p>O pedido será marcado como indeferido e não executará a ação solicitada.</p>
        )}
      </ConfirmDialog>

      {solicitacaoDetalhada && (
        <div className="modal-backdrop" onMouseDown={() => setSolicitacaoDetalhada(null)}>
          <section
            className="modal status-modal lgpd-detalhe-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lgpd-detalhe-titulo"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <h2 id="lgpd-detalhe-titulo" className="modal-title">Dados do titular</h2>
            {carregandoTitular && <p>Carregando dados…</p>}
            {erroTitular && <p className="servico-modal-erro" role="alert">{erroTitular}</p>}
            {titular && (
              <dl className="lgpd-titular-dados">
                <div><dt>Nome</dt><dd>{titular.nome}</dd></div>
                <div><dt>Tipo de titular</dt><dd>{ROTULOS_TITULAR[titular.tipo]}</dd></div>
                <div><dt>CPF</dt><dd>{titular.cpf ?? '—'}</dd></div>
                <div><dt>E-mail</dt><dd>{titular.email ?? '—'}</dd></div>
                <div><dt>CRO</dt><dd>{titular.cro ?? '—'}</dd></div>
                <div><dt>Atendimentos vinculados</dt><dd>{titular.servicosCount}</dd></div>
                <div><dt>Anonimizado</dt><dd>{titular.anonimizado ? 'Sim' : 'Não'}</dd></div>
                {solicitacaoDetalhada.resultado && (
                  <div className="lgpd-resultado">
                    <dt>Resultado</dt>
                    <dd><pre>{solicitacaoDetalhada.resultado}</pre></dd>
                  </div>
                )}
              </dl>
            )}
            <div className="modal-actions">
              <button type="button" className="btn-secondary" onClick={() => setSolicitacaoDetalhada(null)}>
                Fechar
              </button>
            </div>
          </section>
        </div>
      )}
    </Layout>
  );
}
