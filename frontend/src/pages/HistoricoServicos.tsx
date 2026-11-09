
import { useEffect, useState } from 'react';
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
  const [carregandoServicos, setCarregandoServicos] = useState(false);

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

  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregarFiltros() {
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
        setErro('Não foi possível carregar todos os filtros.');
      }

      setCarregandoServicos(false);
    }

    void carregarFiltros();

    return () => {
      ativo = false;
    };
  }, []);

  const intervaloInvalido =
    Boolean(filtrosAplicados.dataInicio && filtrosAplicados.dataFim) &&
    filtrosAplicados.dataInicio > filtrosAplicados.dataFim;

  useEffect(() => {
    if (intervaloInvalido) {
      setServicos([]);
      return;
    }

    let ativo = true;

    async function carregarServicos() {
      setCarregandoServicos(true);
      setErro(null);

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
          setErro(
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
  }, [filtrosAplicados, intervaloInvalido]);
  function aplicarFiltros() {
    setErro(null);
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
    setErro(null);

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
                onChange={(event) => setProfissionalId(event.target.value)}
              >
                <option value="">Todos os dentistas</option>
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
                onChange={(event) => setProcedimentoId(event.target.value)}
              >
                <option value="">Todos os procedimentos</option>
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

        {carregandoServicos && <p>Carregando histórico de serviços...</p>}

        {erro && (
          <div className="login-error" role="alert" style={{ marginTop: 14 }}>
            {erro}
          </div>
        )}

        {intervaloInvalido && (
          <div className="proc-alert" role="alert">
            A data inicial deve ser anterior ou igual à data final.
          </div>
        )}

        <section aria-labelledby="historico-servicos-titulo">
          <div className="page-header">
            <div>
              <h2 id="historico-servicos-titulo">Serviços encontrados</h2>
              <p>{servicos.length} registro(s) encontrado(s)</p>
            </div>
          </div>

          <div className="report-table-wrap">
            <table className="report-table">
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
                {servicos.map((servico) => (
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

                {servicos.length === 0 && (
                  <tr>
                    <td colSpan={10} className="report-empty">
                      {intervaloInvalido
                        ? 'Corrija o período selecionado.'
                        : 'Nenhum serviço encontrado para os filtros selecionados.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </Layout>
  );
}
