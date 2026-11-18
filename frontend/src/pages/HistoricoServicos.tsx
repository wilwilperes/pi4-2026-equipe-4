import { useEffect, useState } from 'react';
import { AlertaErro, LinhaErro, LinhasCarregando, LinhaVazia } from '../components/EstadosTela';
import { SearchIcon } from '../components/icons';
import Layout from '../components/Layout';
import { api } from '../services/api';
import { listarProcedimentos } from '../services/procedimentos';
import type { Profissional, Procedimento } from '../types';
import {
  listarServicos,
  type ServicoAtendimento,
} from '../services/servicos';

function hojeIso(): string {
  const data = new Date();
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function primeiroDiaMes(): string {
  const data = new Date();
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-01`;
}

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

function moeda(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function statusTexto(status: ServicoAtendimento['statusRepasse']): string {
  if (status === 'PAGO') return 'Pago';
  if (status === 'ESTORNADO') return 'Estornado';
  return 'Pendente';
}

export default function HistoricoServicos() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [servicos, setServicos] = useState<ServicoAtendimento[]>([]);
  const [carregandoFiltros, setCarregandoFiltros] = useState(true);
  const [erroFiltros, setErroFiltros] = useState<string | null>(null);
  const [tentativaFiltros, setTentativaFiltros] = useState(0);
  const [carregandoServicos, setCarregandoServicos] = useState(true);
  const [erroServicos, setErroServicos] = useState<string | null>(null);
  const [tentativaServicos, setTentativaServicos] = useState(0);

  const [dataInicio, setDataInicio] = useState(primeiroDiaMes);
  const [dataFim, setDataFim] = useState(hojeIso);
  const [profissionalId, setProfissionalId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [status, setStatus] = useState('');

  const [filtrosAplicados, setFiltrosAplicados] = useState({
    dataInicio: primeiroDiaMes(),
    dataFim: hojeIso(),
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
          api.get<Profissional[]>('/professionals/getall-professionals'),
          listarProcedimentos(),
        ]);

      if (!ativo) return;

      if (resultadoProfissionais.status === 'fulfilled') {
        setProfissionais(
          resultadoProfissionais.value.filter((item) => item.ativo),
        );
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
                  <th>Desconto</th>
                  <th>Repasse</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {carregandoTabela && <LinhasCarregando colunas={10} />}

                {!carregandoTabela && servicosVisiveis.map((servico) => (
                  <tr key={servico.id}>
                    <td>{dataBr(servico.dataAtendimento)}</td>
                    <td title={servico.professional.nome}>{servico.professional.nome}</td>
                    <td title={servico.procedure.nome}>
                      {servico.procedure.nome}
                    </td>
                    <td title={servico.pacienteNome}>{servico.pacienteNome}</td>
                    <td>{servico.pacienteTipo}</td>
                    <td>{servico.formaPagamento}</td>
                    <td>{moeda(servico.valorBruto)}</td>
                    <td>{moeda(servico.valorBruto - servico.valorLiquido)}</td>
                    <td>{moeda(servico.valorProfissional)}</td>
                    <td>
                      <span
                        className={`report-status ${servico.statusRepasse.toLowerCase()}`}
                      >
                        {statusTexto(servico.statusRepasse)}
                      </span>
                    </td>
                  </tr>
                ))}

                {!carregandoTabela && !erroServicos && servicosVisiveis.length === 0 && (
                  <LinhaVazia
                    colunas={10}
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
                    colunas={10}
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
