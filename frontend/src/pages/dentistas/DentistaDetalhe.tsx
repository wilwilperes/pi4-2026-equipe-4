import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import EnvioRelatorioModal from '../../components/EnvioRelatorioModal';
import { LinhaErro, LinhasCarregando, LinhaVazia } from '../../components/EstadosTela';
import IconButton from '../../components/IconButton';
import ProfilePhoto from '../../components/ProfilePhoto';
import { ChevronLeftIcon, PencilIcon, PowerIcon, ToothIcon, UserOffIcon } from '../../components/icons';
import Layout from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro } from '../../services/comum';
import {
  alterarStatusDentista,
  buscarDentista,
  enviarFotoDentista,
  removerFotoDentista,
  salvarEdicaoDentista,
} from '../../services/dentistas';
import { listarProcedimentos } from '../../services/procedimentos';
import {
  formatarMoeda,
  listarServicos,
  ROTULO_STATUS_REPASSE,
  type ServicoAtendimento,
} from '../../services/servicos';
import type { DadosDentista, Procedimento, Profissional } from '../../types';
import DentistaForm from './DentistaForm';

export default function DentistaDetalhe() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.funcoes.includes('ADMIN') ?? false;

  const [dentista, setDentista] = useState<Profissional | null>(null);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [salvando, setSalvando] = useState(false);
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);
  const [versaoFormulario, setVersaoFormulario] = useState(0);
  const [confirmarStatus, setConfirmarStatus] = useState(false);
  const [alterandoStatus, setAlterandoStatus] = useState(false);
  const [enviandoRelatorio, setEnviandoRelatorio] = useState(false);

  const [servicos, setServicos] = useState<ServicoAtendimento[]>([]);
  const [carregandoServicos, setCarregandoServicos] = useState(isAdmin);
  const [erroServicos, setErroServicos] = useState<string | null>(null);
  const [tentativaServicos, setTentativaServicos] = useState(0);

  const editando = isAdmin && Boolean(dentista?.ativo) && params.get('editar') === '1';

  function setEditando(ligar: boolean) {
    setErroFormulario(null);
    setParams(ligar ? { editar: '1' } : {}, { replace: true });
  }

  useEffect(() => {
    let ativo = true;

    Promise.all([buscarDentista(id), listarProcedimentos()])
      .then(([profissional, listaProcedimentos]) => {
        if (!ativo) return;
        setDentista(profissional);
        setProcedimentos(listaProcedimentos);
      })
      .catch((e) => {
        if (!ativo) return;
        if (e instanceof ApiError && (e.status === 404 || e.status === 400)) {
          setErro('Dentista não encontrado.');
        } else {
          setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar os dados do dentista.');
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [id]);

  useEffect(() => {
    if (!isAdmin) return;
    let ativo = true;

    async function carregarServicos() {
      setCarregandoServicos(true);
      setErroServicos(null);
      try {
        const resultado = await listarServicos({ profissionalId: id });
        if (ativo) setServicos(resultado.servicos.filter((servico) => !servico.cancelado));
      } catch (e) {
        if (ativo) setErroServicos(e instanceof ApiError ? e.message : 'Não foi possível carregar os serviços.');
      } finally {
        if (ativo) setCarregandoServicos(false);
      }
    }

    void carregarServicos();

    return () => {
      ativo = false;
    };
  }, [id, isAdmin, tentativaServicos]);

  function abrirServico(servico: ServicoAtendimento) {
    navigate(`/dentistas/${id}/servicos/${servico.id}`, { state: { servico } });
  }

  async function salvar(dados: DadosDentista, arquivo: File | null, removerFoto: boolean) {
    if (!dentista) return;
    setSalvando(true);
    setErroFormulario(null);

    try {
      const { falhas } = await salvarEdicaoDentista(dentista, dados);
      if (arquivo) await enviarFotoDentista(dentista.id, arquivo);
      else if (removerFoto && dentista.fotoUrl) await removerFotoDentista(dentista.id);
      const recarregado = await buscarDentista(dentista.id);
      setDentista(recarregado);
      setVersaoFormulario((v) => v + 1);

      if (falhas.length === 0) {
        setEditando(false);
        toast.sucesso('Dentista atualizado com sucesso.');
        return;
      }

      const detalhes = falhas
        .map((falha) => {
          const nome = procedimentos.find((p) => p.id === falha.procedimentoId)?.nome ?? 'procedimento';
          return `${nome}: ${falha.mensagem}`;
        })
        .join(' ');
      setErroFormulario(`Os dados foram salvos, mas algumas regras de repasse não foram atualizadas. ${detalhes}`);
    } catch (e) {
      setErroFormulario(mensagemErro(e, 'salvar as alterações'));
    } finally {
      setSalvando(false);
    }
  }

  async function alterarStatus() {
    if (!dentista) return;
    const ativar = !dentista.ativo;
    setAlterandoStatus(true);

    try {
      const { ativo } = await alterarStatusDentista(dentista.id, ativar);
      setDentista({ ...dentista, ativo });
      if (!ativo) setEditando(false);
      toast.sucesso(ativo ? `Dentista “${dentista.nome}” reativado.` : `Dentista “${dentista.nome}” desativado.`);
    } catch (e) {
      toast.erro(mensagemErro(e, ativar ? 'reativar o dentista' : 'desativar o dentista'));
    } finally {
      setAlterandoStatus(false);
      setConfirmarStatus(false);
    }
  }

  const contratos = dentista?.contratos ?? [];
  const repassePendente = servicos
    .filter((servico) => servico.statusRepasse === 'PENDENTE')
    .reduce((soma, servico) => soma + servico.valorProfissional, 0);

  const quantidadePorProcedimento = servicos.reduce<Record<string, number>>((mapa, servico) => {
    mapa[servico.procedure.id] = (mapa[servico.procedure.id] ?? 0) + 1;
    return mapa;
  }, {});

  const percentuais = [...new Set(contratos.map((contrato) => contrato.porcentagemPadrao))].sort((a, b) => a - b);
  const repassePadrao =
    percentuais.length === 0
      ? '—'
      : percentuais.length === 1
        ? `${percentuais[0]}%`
        : `${percentuais[0]}–${percentuais[percentuais.length - 1]}%`;

  const statusPill = dentista ? (
    <span className={'status-pill' + (dentista.ativo ? '' : ' off')}>
      Status: {dentista.ativo ? 'Ativo' : 'Desativado'}
    </span>
  ) : (
    <span />
  );

  const acoes = (
    <div className="dd-acoes">
      {isAdmin && dentista && (
        <div className="dd-relatorio-moldura">
          <button
            type="button"
            className="dd-relatorio"
            disabled={!dentista.ativo}
            title={dentista.ativo ? 'Enviar relatório por e-mail' : 'Dentistas desativados não recebem relatório'}
            onClick={() => setEnviandoRelatorio(true)}
          >
            Enviar relatório
          </button>
        </div>
      )}

      <div className="icon-group">
        <IconButton label="Voltar para dentistas" size="lg" onClick={() => navigate('/dentistas')}>
          <ChevronLeftIcon />
        </IconButton>
        {isAdmin && dentista && (
          <>
            <IconButton
              label={editando ? 'Cancelar edição' : 'Editar dentista'}
              size="lg"
              ativo={editando}
              indisponivel={dentista.ativo ? undefined : 'Reative o dentista para editar'}
              onClick={() => setEditando(!editando)}
            >
              <PencilIcon />
            </IconButton>
            <IconButton
              label={dentista.ativo ? 'Desativar dentista' : 'Reativar dentista'}
              variante={dentista.ativo ? 'perigo' : 'sucesso'}
              size="lg"
              onClick={() => setConfirmarStatus(true)}
            >
              {dentista.ativo ? <UserOffIcon /> : <PowerIcon />}
            </IconButton>
          </>
        )}
      </div>
    </div>
  );

  return (
    <Layout
      title="Cirurgiões Dentistas"
      subtitle={editando ? 'Edite os dados e as regras de repasse do profissional' : 'Dados do profissional cadastrado no sistema'}
    >
      <div className={editando ? 'proc-form-page dentist-form-page' : 'proc-page dentista-detalhe'}>
        {(!dentista || editando) && (
          <div className="dentist-detail-toolbar">
            {statusPill}
            {acoes}
          </div>
        )}

        {editando && (
          <p className="proc-edit-hint" role="status">
            Modo de edição — altere os campos e clique em <b>Salvar alterações</b>.
          </p>
        )}

        {erro && (
          <div className="proc-alert" role="alert">
            <span>{erro}</span>
            <Link to="/dentistas" className="proc-link-btn">
              Voltar para a lista
            </Link>
          </div>
        )}

        {carregando && (
          <div className="proc-card" aria-busy="true">
            {[0, 1, 2].map((item) => (
              <div key={item} className="proc-field">
                <span className="skeleton-bar short" />
                <span className="skeleton-bar tall" />
              </div>
            ))}
          </div>
        )}

        {dentista && editando && (
          <DentistaForm
            key={`${dentista.id}-${versaoFormulario}`}
            inicial={dentista}
            enviando={salvando}
            erroServidor={erroFormulario}
            submitLabel="Salvar alterações"
            onSubmit={salvar}
            onCancelar={() => setEditando(false)}
          />
        )}

        {dentista && !editando && (
          <>
            <section className="dd-topo" aria-label="Dados do dentista">
              <ProfilePhoto nome={dentista.nome} fotoUrl={dentista.fotoUrl} className="dentist-avatar dd-foto" />

              <div className="dd-conteudo">
                <div className="dd-barra">
                  {statusPill}
                  {acoes}
                </div>

                <div className="dd-cartao">
                  <div className="dd-identificacao">
                    <h2>{dentista.nome}</h2>
                    <p>
                      Especialidade:{' '}
                      {dentista.especialidade.length > 0 ? dentista.especialidade.join(', ') : 'Não informada'}
                    </p>
                    <p>{dentista.cro}</p>
                  </div>

                  <div className="dd-repasse">
                    <span>Repasse padrão</span>
                    <strong>{repassePadrao}</strong>
                  </div>
                </div>
              </div>
            </section>

            <div className="dentist-detail-field">
              <span>Email</span>
              <p>{dentista.email || 'Não informado'}</p>
            </div>

            <div className="dentist-detail-field">
              <span>Dados bancários</span>
              {dentista.dadosBancarios && Object.values(dentista.dadosBancarios).some(Boolean) ? (
                <p className="dd-bancarios">
                  {dentista.dadosBancarios.banco && <span>Banco: {dentista.dadosBancarios.banco}</span>}
                  {dentista.dadosBancarios.agencia && <span>Agência: {dentista.dadosBancarios.agencia}</span>}
                  {dentista.dadosBancarios.conta && <span>Conta: {dentista.dadosBancarios.conta}</span>}
                  {dentista.dadosBancarios.pix && <span>PIX: {dentista.dadosBancarios.pix}</span>}
                </p>
              ) : (
                <p>Dados bancários não informados.</p>
              )}
            </div>

            <div className="dentist-detail-field">
              <span>Procedimentos que o profissional realiza</span>

              {contratos.length > 0 ? (
                <ul className="dentist-detail-procedures">
                  {contratos.map((contrato) => {
                    const procedimento = procedimentos.find((item) => item.id === contrato.procedimentoId);

                    return (
                      <li key={contrato.procedimentoId}>
                        <div className="dd-procedimento">
                          <span className="dd-procedimento-nome">
                            {procedimento?.nome ?? 'Procedimento não encontrado'}
                            {procedimento && !procedimento.ativo && (
                              <span className="badge-off dentist-procedure-off">Desativado</span>
                            )}
                          </span>
                          <small>
                            Repasse {contrato.porcentagemPadrao}% · {contrato.porcentagemComInsumoClinica}% com insumo
                            da clínica
                          </small>
                        </div>

                        {isAdmin && !carregandoServicos && !erroServicos && (
                          <span className="dentist-procedure-count">
                            Quantidade realizado <b>{quantidadePorProcedimento[contrato.procedimentoId] ?? 0}</b>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p>Nenhum procedimento contratado.</p>
              )}
            </div>
          </>
        )}

        {isAdmin && dentista && !editando && (
          <section className="patient-history" aria-labelledby="dentista-servicos-titulo">
            <div className="dentist-services-head">
              <h3 id="dentista-servicos-titulo" className="patient-history-title">
                Serviços realizados
              </h3>
              {!carregandoServicos && !erroServicos && servicos.length > 0 && (
                <span>
                  {servicos.length} serviço(s) · repasse pendente <b>{formatarMoeda(repassePendente)}</b>
                </span>
              )}
            </div>

            <div className="report-table-wrap">
              <table className="report-table" aria-busy={carregandoServicos}>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Paciente</th>
                    <th>Procedimento</th>
                    <th>Valor</th>
                    <th>Repasse</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {carregandoServicos && <LinhasCarregando colunas={6} linhas={3} />}

                  {!carregandoServicos &&
                    !erroServicos &&
                    servicos.map((servico) => (
                      <tr
                        key={servico.id}
                        className="clickable-row"
                        tabIndex={0}
                        onClick={() => abrirServico(servico)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            abrirServico(servico);
                          }
                        }}
                        aria-label={`Abrir serviço de ${servico.pacienteNome} em ${servico.dataAtendimento}`}
                      >
                        <td>{servico.dataAtendimento}</td>
                        <td title={servico.pacienteNome}>{servico.pacienteNome}</td>
                        <td title={servico.procedure.nome}>{servico.procedure.nome}</td>
                        <td>{formatarMoeda(servico.valorBruto)}</td>
                        <td>{formatarMoeda(servico.valorProfissional)}</td>
                        <td>
                          <span className={`report-status ${servico.statusRepasse.toLowerCase()}`}>
                            {ROTULO_STATUS_REPASSE[servico.statusRepasse]}
                          </span>
                        </td>
                      </tr>
                    ))}

                  {!carregandoServicos && !erroServicos && servicos.length === 0 && (
                    <LinhaVazia
                      colunas={6}
                      icone={<ToothIcon />}
                      titulo="Nenhum serviço registrado"
                      descricao="Os serviços realizados por este dentista aparecerão aqui."
                    />
                  )}

                  {!carregandoServicos && erroServicos && (
                    <LinhaErro
                      colunas={6}
                      titulo="Não foi possível carregar os serviços"
                      mensagem={erroServicos}
                      onTentarNovamente={() => setTentativaServicos((n) => n + 1)}
                    />
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <ConfirmDialog
        aberto={confirmarStatus}
        titulo={dentista?.ativo ? 'Desativar dentista?' : 'Reativar dentista?'}
        confirmarLabel={dentista?.ativo ? 'Sim, desativar' : 'Sim, reativar'}
        processando={alterandoStatus}
        processandoLabel={dentista?.ativo ? 'Desativando…' : 'Reativando…'}
        tipo="aviso"
        onConfirmar={alterarStatus}
        onCancelar={() => setConfirmarStatus(false)}
      >
        {dentista?.ativo ? (
          <>
            <p>
              <b>{dentista?.nome}</b> deixará de aparecer para novos registros de serviço.
            </p>
            <p>Os serviços e repasses já registrados não serão alterados.</p>
          </>
        ) : (
          <p>
            <b>{dentista?.nome}</b> voltará a aparecer para novos registros de serviço.
          </p>
        )}
      </ConfirmDialog>

      {enviandoRelatorio && dentista && (
        <EnvioRelatorioModal dentista={dentista} onFechar={() => setEnviandoRelatorio(false)} />
      )}

    </Layout>
  );
}
