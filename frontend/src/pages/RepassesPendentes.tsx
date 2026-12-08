import { useEffect, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertaErro, LinhaErro, LinhasCarregando } from '../components/EstadosTela';
import { SearchIcon } from '../components/icons';
import Layout from '../components/Layout';
import { listarDentistasAtivos } from '../services/dentistas';
import { listarProcedimentos } from '../services/procedimentos';
import {
  formatarMoeda as moeda,
  listarRepassesPendentes,
  ROTULO_FORMA_PAGAMENTO_CURTO,
  ROTULO_TIPO_PACIENTE,
  type ServicoAtendimento,
} from '../services/servicos';
import type { Procedimento, Profissional } from '../types';

const COLUNAS = 11;

const FILTROS_INICIAIS = { profissionalId: '', procedimentoId: '', dataInicio: '', dataFim: '' };

function dataParaApi(data: string): string | undefined {
  if (!data) return undefined;

  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

function dataBr(data: string): string {
  if (!data) return '-';
  if (data.includes('/')) return data;

  const [ano, mes, dia] = data.split('T')[0].split('-');
  return `${dia}/${mes}/${ano}`;
}

export default function RepassesPendentes() {
  const navigate = useNavigate();

  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [servicos, setServicos] = useState<ServicoAtendimento[]>([]);

  const [profissionalId, setProfissionalId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

  const [filtrosAplicados, setFiltrosAplicados] = useState(FILTROS_INICIAIS);

  const [carregandoFiltros, setCarregandoFiltros] = useState(true);
  const [erroFiltros, setErroFiltros] = useState<string | null>(null);
  const [tentativaFiltros, setTentativaFiltros] = useState(0);
  const [carregandoServicos, setCarregandoServicos] = useState(true);
  const [erroServicos, setErroServicos] = useState<string | null>(null);
  const [tentativaServicos, setTentativaServicos] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function carregarFiltros() {
      setCarregandoFiltros(true);
      setErroFiltros(null);

      const [resultadoProfissionais, resultadoProcedimentos] = await Promise.allSettled([
        listarDentistasAtivos(),
        listarProcedimentos(),
      ]);

      if (!ativo) return;

      if (resultadoProfissionais.status === 'fulfilled') {
        setProfissionais(resultadoProfissionais.value);
      }

      if (resultadoProcedimentos.status === 'fulfilled') {
        setProcedimentos(resultadoProcedimentos.value.filter((p) => p.ativo));
      }

      if (resultadoProfissionais.status === 'rejected' || resultadoProcedimentos.status === 'rejected') {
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

    async function carregarRepasses() {
      setCarregandoServicos(true);
      setErroServicos(null);

      try {
        const resultado = await listarRepassesPendentes({
          inicio: dataParaApi(filtrosAplicados.dataInicio),
          fim: dataParaApi(filtrosAplicados.dataFim),
          profissionalId: filtrosAplicados.profissionalId || undefined,
        });

        if (!ativo) return;

        setServicos(
          resultado.servicos.filter(
            (servico) =>
              servico.statusRepasse === 'PENDENTE' &&
              !servico.cancelado &&
              (!filtrosAplicados.procedimentoId || servico.procedure.id === filtrosAplicados.procedimentoId),
          ),
        );
      } catch (erroConsulta) {
        if (!ativo) return;

        setServicos([]);
        setErroServicos(
          erroConsulta instanceof Error ? erroConsulta.message : 'Não foi possível consultar os repasses pendentes.',
        );
      } finally {
        if (ativo) setCarregandoServicos(false);
      }
    }

    void carregarRepasses();

    return () => {
      ativo = false;
    };
  }, [filtrosAplicados, intervaloInvalido, tentativaServicos]);

  const carregandoTabela = carregandoServicos && !intervaloInvalido;
  const servicosVisiveis = intervaloInvalido || erroServicos ? [] : servicos;

  function limparFiltros() {
    setProfissionalId('');
    setProcedimentoId('');
    setDataInicio('');
    setDataFim('');
    setFiltrosAplicados(FILTROS_INICIAIS);
  }

  function aplicarFiltros() {
    setFiltrosAplicados({ profissionalId, procedimentoId, dataInicio, dataFim });
  }

  function abrir(servico: ServicoAtendimento) {
    // A lista traz repasses (parcelas); o detalhe e o pagamento são feitos pelo serviço.
    const servicoId = servico.servicoRealizadoId ?? servico.id;
    navigate(`/repasses-pendentes/${servicoId}`, { state: { servico: { ...servico, id: servicoId } } });
  }

  function abrirPeloTeclado(event: KeyboardEvent<HTMLTableRowElement>, servico: ServicoAtendimento) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      abrir(servico);
    }
  }

  return (
    <Layout title="Repasses pendentes" subtitle="Repasses a serem feitos aos Dentistas">
      <div className="repasses-page">
        <div className="card repasses-filtros">
          <h2>Filtros</h2>

          <div className="repasses-filtros-grid">
            <div className="repasses-campo repasses-campo-dentista">
              <label htmlFor="profissional">Dentista</label>
              <select
                id="profissional"
                value={profissionalId}
                disabled={carregandoFiltros}
                onChange={(e) => setProfissionalId(e.target.value)}
              >
                <option value="">{carregandoFiltros ? 'Carregando…' : 'Todos os dentistas'}</option>
                {profissionais.map((profissional) => (
                  <option key={profissional.id} value={profissional.id}>
                    {profissional.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="repasses-campo">
              <label htmlFor="dataInicio">De</label>
              <input
                id="dataInicio"
                type="date"
                value={dataInicio}
                max={dataFim || undefined}
                onChange={(e) => setDataInicio(e.target.value)}
              />
            </div>

            <div className="repasses-campo">
              <label htmlFor="dataFim">Até</label>
              <input
                id="dataFim"
                type="date"
                value={dataFim}
                min={dataInicio || undefined}
                onChange={(e) => setDataFim(e.target.value)}
              />
            </div>

            <div className="repasses-campo repasses-campo-procedimento">
              <label htmlFor="procedimento">Procedimento</label>
              <select
                id="procedimento"
                value={procedimentoId}
                disabled={carregandoFiltros}
                onChange={(e) => setProcedimentoId(e.target.value)}
              >
                <option value="">{carregandoFiltros ? 'Carregando…' : 'Todos os procedimentos'}</option>
                {procedimentos.map((procedimento) => (
                  <option key={procedimento.id} value={procedimento.id}>
                    {procedimento.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="repasses-filtros-acoes">
              <button type="button" className="repasses-btn-limpar" onClick={limparFiltros}>
                Limpar filtros
              </button>

              <button type="button" className="repasses-btn-aplicar" onClick={aplicarFiltros}>
                <SearchIcon />
                Aplicar filtros
              </button>
            </div>
          </div>
        </div>

        <div className="repasses-avisos">
          {erroFiltros && (
            <AlertaErro mensagem={erroFiltros} onTentarNovamente={() => setTentativaFiltros((n) => n + 1)} />
          )}

          {intervaloInvalido && <AlertaErro mensagem="A data inicial deve ser anterior ou igual à data final." />}
        </div>

        <div className="report-table-wrap repasses-table-wrap">
          <table className="report-table repasses-table" aria-busy={carregandoTabela}>
            <thead>
              <tr>
                <th>Dentista</th>
                <th>Procedimento</th>
                <th>Paciente</th>
                <th>Tipo</th>
                <th>Pagamento</th>
                <th>Valor</th>
                <th>Taxa</th>
                <th>Desconto</th>
                <th>Repasse</th>
                <th>Data</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {carregandoTabela && <LinhasCarregando colunas={COLUNAS} />}

              {!carregandoTabela &&
                servicosVisiveis.map((servico) => (
                  <tr
                    key={servico.id}
                    className="repasses-row"
                    tabIndex={0}
                    onClick={() => abrir(servico)}
                    onKeyDown={(event) => abrirPeloTeclado(event, servico)}
                    aria-label={`Abrir repasse de ${servico.professional.nome} para ${servico.pacienteNome} em ${dataBr(servico.dataAtendimento)}`}
                  >
                    <td title={servico.professional.nome}>{servico.professional.nome}</td>
                    <td title={servico.procedure.nome}>{servico.procedure.nome}</td>
                    <td title={servico.pacienteNome}>{servico.pacienteNome}</td>
                    <td>{ROTULO_TIPO_PACIENTE[servico.pacienteTipo] ?? servico.pacienteTipo}</td>
                    <td>{ROTULO_FORMA_PAGAMENTO_CURTO[servico.formaPagamento] ?? servico.formaPagamento}</td>
                    <td>{moeda(servico.valorBruto)}</td>
                    <td>{servico.taxaDesconto.toLocaleString('pt-BR')}%</td>
                    <td>{moeda(servico.valorBruto - servico.valorLiquido)}</td>
                    <td>{moeda(servico.valorProfissional)}</td>
                    <td>{dataBr(servico.dataAtendimento)}</td>
                    <td>
                      <span className="report-status pendente">Pendente</span>
                    </td>
                  </tr>
                ))}

              {!carregandoTabela && !erroServicos && servicosVisiveis.length === 0 && (
                <tr>
                  <td colSpan={COLUNAS} className="report-empty">
                    {intervaloInvalido
                      ? 'Corrija as datas do filtro para consultar os repasses'
                      : 'Nenhum procedimento pendente'}
                  </td>
                </tr>
              )}

              {!carregandoTabela && erroServicos && !intervaloInvalido && (
                <LinhaErro
                  colunas={COLUNAS}
                  titulo="Não foi possível carregar os repasses"
                  mensagem={erroServicos}
                  onTentarNovamente={() => setTentativaServicos((n) => n + 1)}
                />
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
