import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertaErro, LinhaErro, LinhasCarregando, LinhaVazia } from '../components/EstadosTela';
import { SearchIcon } from '../components/icons';
import Layout from '../components/Layout';
import { listarDentistasAtivos } from '../services/dentistas';
import { listarProcedimentos } from '../services/procedimentos';
import type { Profissional, Procedimento } from '../types';
import {
  formatarMoeda as moeda,
  listarServicos,
  ROTULO_FORMA_PAGAMENTO,
  ROTULO_STATUS_PAGAMENTO,
  ROTULO_STATUS_REPASSE,
  ROTULO_TIPO_PACIENTE,
  type ServicoAtendimento,
} from '../services/servicos';

function dataParaApi(data: string): string | undefined {
  if (!data) return undefined;

  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

function dataBr(data: string): string {
  if (data.includes('/')) return data;

  const [ano, mes, dia] = data.split('T')[0].split('-');
  return `${dia}/${mes}/${ano}`;
}

export default function HistoricoServicos() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [servicos, setServicos] = useState<ServicoAtendimento[]>([]);
  const navigate = useNavigate();
  const [carregandoFiltros, setCarregandoFiltros] = useState(true);
  const [erroFiltros, setErroFiltros] = useState<string | null>(null);
  const [tentativaFiltros, setTentativaFiltros] = useState(0);
  const [carregandoServicos, setCarregandoServicos] = useState(true);
  const [erroServicos, setErroServicos] = useState<string | null>(null);
  const [tentativaServicos, setTentativaServicos] = useState(0);

  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [profissionalId, setProfissionalId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [status, setStatus] = useState('');

  const [filtrosAplicados, setFiltrosAplicados] = useState({
    dataInicio: '',
    dataFim: '',
    profissionalId: '',
    procedimentoId: '',
    status: '',
  });

  useEffect(() => {
    let ativo = true;

    async function carregarFiltros() {
      setCarregandoFiltros(true);
      setErroFiltros(null);

      const [resultadoProfissionais, resultadoProcedimentos] =
        await Promise.allSettled([
          listarDentistasAtivos(),
          listarProcedimentos(),
        ]);

      if (!ativo) return;

      if (resultadoProfissionais.status === 'fulfilled') {
        setProfissionais(resultadoProfissionais.value);
      }

      if (resultadoProcedimentos.status === 'fulfilled') {
        setProcedimentos(
          resultadoProcedimentos.value.filter((item) => item.ativo),
        );
      }

      if (
        resultadoProfissionais.status === 'rejected' ||
        resultadoProcedimentos.status === 'rejected'
      ) {
        setErroFiltros('Não foi possível carregar a lista de dentistas e procedimentos.');
      }

      setCarregandoFiltros(false);
    }

    void carregarFiltros();

    return () => {
      ativo = false;
    };
  }, [tentativaFiltros]);

  const intervaloInvalido =
    Boolean(filtrosAplicados.dataInicio && filtrosAplicados.dataFim) &&
    filtrosAplicados.dataInicio > filtrosAplicados.dataFim;

  useEffect(() => {
    if (intervaloInvalido) return;

    let ativo = true;

    async function carregarServicos() {
      setCarregandoServicos(true);
      setErroServicos(null);

      try {
        const resultado = await listarServicos({
          inicio: dataParaApi(filtrosAplicados.dataInicio),
          fim: dataParaApi(filtrosAplicados.dataFim),
          profissionalId: filtrosAplicados.profissionalId || undefined,
          procedimentoId: filtrosAplicados.procedimentoId || undefined,
          statusRepasse: filtrosAplicados.status
            ? (filtrosAplicados.status as ServicoAtendimento['statusRepasse'])
            : undefined,
        });

        if (ativo) {
          setServicos(
            resultado.servicos.filter((servico) => !servico.cancelado),
          );
        }
      } catch (error) {
        if (ativo) {
          setServicos([]);
          setErroServicos(
            error instanceof Error
              ? error.message
              : 'Não foi possível carregar o histórico de serviços.',
          );
        }
      } finally {
        if (ativo) setCarregandoServicos(false);
      }
    }

    void carregarServicos();

    return () => {
      ativo = false;
    };
  }, [filtrosAplicados, intervaloInvalido, tentativaServicos]);

  const carregandoTabela = carregandoServicos && !intervaloInvalido;
  const servicosVisiveis = intervaloInvalido || erroServicos ? [] : servicos;

  function abrir(servico: ServicoAtendimento) {
    navigate(`/historico-servicos/${servico.id}`, { state: { servico } });
  }

  function aplicarFiltros() {
    setFiltrosAplicados({
      dataInicio,
      dataFim,
      profissionalId,
      procedimentoId,
      status,
    });
  }

  function limparFiltros() {
    setDataInicio('');
    setDataFim('');
    setProfissionalId('');
    setProcedimentoId('');
    setStatus('');

    setFiltrosAplicados({
      dataInicio: '',
      dataFim: '',
      profissionalId: '',
      procedimentoId: '',
      status: '',
    });
  }

  return (
    <Layout
      title="Histórico de Serviços"
      subtitle="Consulte os serviços realizados na clínica"
    >
      <div className="report-page">

        <section
          className="report-filter-card historico-filter-card"
          aria-labelledby="historico-filtros-titulo"
        >
          <h2 id="historico-filtros-titulo">Filtros</h2>

          <div className="report-filter-fields historico-filter-fields">
            <label
              className="report-field historico-campo-dentista"
              htmlFor="historico-profissional"
            >
              <span>Dentista</span>
              <select
                id="historico-profissional"
                value={profissionalId}
                disabled={carregandoFiltros}
                onChange={(event) => setProfissionalId(event.target.value)}
              >
                <option value="">{carregandoFiltros ? 'Carregando…' : 'Todos os dentistas'}</option>
                {profissionais.map((profissional) => (
                  <option key={profissional.id} value={profissional.id}>
                    {profissional.nome}
                  </option>
                ))}
              </select>
            </label>

            <label
              className="report-field historico-campo-status"
              htmlFor="historico-status"
            >
              <span>Status</span>
              <select
                id="historico-status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">Todos os status</option>
                <option value="PENDENTE">Pendente</option>
                <option value="PAGO">Pago</option>
                <option value="ESTORNADO">Estornado</option>
              </select>
            </label>

            <label
              className="report-field historico-campo-procedimento"
              htmlFor="historico-procedimento"
            >
              <span>Procedimento</span>
              <select
                id="historico-procedimento"
                value={procedimentoId}
                disabled={carregandoFiltros}
                onChange={(event) => setProcedimentoId(event.target.value)}
              >
                <option value="">{carregandoFiltros ? 'Carregando…' : 'Todos os procedimentos'}</option>
                {procedimentos.map((procedimento) => (
                  <option key={procedimento.id} value={procedimento.id}>
                    {procedimento.nome}
                  </option>
                ))}
              </select>
            </label>

            <label
              className="report-field historico-campo-inicio"
              htmlFor="historico-data-inicio"
            >
              <span>De</span>
              <input
                id="historico-data-inicio"
                type="date"
                value={dataInicio}
                max={dataFim || undefined}
                onChange={(event) => setDataInicio(event.target.value)}
              />
            </label>

            <label
              className="report-field historico-campo-fim"
              htmlFor="historico-data-fim"
            >
              <span>Até</span>
              <input
                id="historico-data-fim"
                type="date"
                value={dataFim}
                min={dataInicio || undefined}
                onChange={(event) => setDataFim(event.target.value)}
              />
            </label>
          </div>

          <div className="repasses-filtros-acoes">
            <button
              type="button"
              className="repasses-btn-limpar"
              onClick={limparFiltros}
            >
              Limpar filtros
            </button>

            <button
              type="button"
              className="repasses-btn-aplicar"
              onClick={aplicarFiltros}
            >
              Aplicar filtros
            </button>
          </div>
        </section>

        <p className="report-demo-notice" role="status">
          Histórico de serviços consultado na API da clínica.
        </p>

        {erroFiltros && (
          <AlertaErro mensagem={erroFiltros} onTentarNovamente={() => setTentativaFiltros((n) => n + 1)} />
        )}

        {intervaloInvalido && (
          <AlertaErro mensagem="A data inicial deve ser anterior ou igual à data final." />
        )}

        <section aria-labelledby="historico-servicos-titulo">
          <div className="page-header">
            <div>
              <h2 id="historico-servicos-titulo">Serviços encontrados</h2>
              <p aria-live="polite">
                {carregandoTabela
                  ? 'Carregando serviços…'
                  : `${servicosVisiveis.length} registro(s) encontrado(s)`}
              </p>
            </div>
          </div>

          <div className="report-table-wrap">
            <table className="report-table" aria-busy={carregandoTabela}>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Dentista</th>
                  <th>Procedimento</th>
                  <th>Paciente</th>
                  <th>Tipo</th>
                  <th>Pagamento</th>
                  <th>Valor</th>
                  <th>Status do pagamento</th>
                  <th>Saldo devedor</th>
                  <th>Desconto</th>
                  <th>Repasse</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {carregandoTabela && <LinhasCarregando colunas={12} />}

                {!carregandoTabela && servicosVisiveis.map((servico) => (
                  <tr
                    key={servico.id}
                    className="clickable-row"
                    tabIndex={0}
                    onClick={() => abrir(servico)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        abrir(servico);
                      }
                    }}
                    aria-label={`Abrir serviço de ${servico.pacienteNome} com ${servico.professional.nome} em ${dataBr(servico.dataAtendimento)}`}
                  >
                    <td>{dataBr(servico.dataAtendimento)}</td>
                    <td title={servico.professional.nome}>{servico.professional.nome}</td>
                    <td title={servico.procedure.nome}>
                      {servico.procedure.nome}
                    </td>
                    <td title={servico.pacienteNome}>{servico.pacienteNome}</td>
                    <td>{ROTULO_TIPO_PACIENTE[servico.pacienteTipo] ?? servico.pacienteTipo}</td>
                    <td>{ROTULO_FORMA_PAGAMENTO[servico.formaPagamento] ?? servico.formaPagamento}</td>
                    <td>{moeda(servico.valorBruto)}</td>
                    <td>
                      <span className={`report-status ${servico.statusPagamento.toLowerCase()}`}>
                        {ROTULO_STATUS_PAGAMENTO[servico.statusPagamento]}
                      </span>
                    </td>
                    <td>{moeda(Math.max(servico.valorLiquido - servico.valorPago, 0))}</td>
                    <td>{moeda(servico.valorBruto - servico.valorLiquido)}</td>
                    <td>{moeda(servico.valorProfissional)}</td>
                    <td>
                      <span
                        className={`report-status ${servico.statusRepasse.toLowerCase()}`}
                      >
                        {ROTULO_STATUS_REPASSE[servico.statusRepasse]}
                      </span>
                    </td>
                  </tr>
                ))}

                {!carregandoTabela && !erroServicos && servicosVisiveis.length === 0 && (
                  <LinhaVazia
                    colunas={12}
                    icone={<SearchIcon />}
                    titulo={intervaloInvalido ? 'Período inválido' : 'Nenhum serviço encontrado'}
                    descricao={
                      intervaloInvalido
                        ? 'Corrija as datas do filtro para consultar os serviços.'
                        : 'Ajuste ou limpe os filtros para ver outros serviços registrados.'
                    }
                  />
                )}

                {!carregandoTabela && erroServicos && !intervaloInvalido && (
                  <LinhaErro
                    colunas={12}
                    titulo="Não foi possível carregar os serviços"
                    mensagem={erroServicos}
                    onTentarNovamente={() => setTentativaServicos((n) => n + 1)}
                  />
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Layout>
  );
}
