import { useEffect, useState } from 'react';
import { AlertaErro, LinhaErro, LinhasCarregando, LinhaVazia } from '../components/EstadosTela';
import { CheckCircleIcon } from '../components/icons';
import Layout from '../components/Layout';
import { api } from '../services/api';
import {
  listarRepassesPendentes,
  type ServicoAtendimento,
} from '../services/servicos';
import { listarProcedimentos } from '../services/procedimentos';
import type { Procedimento, Profissional } from '../types';

function hojeIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function primeiroDiaMes(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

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

function moeda(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export default function RepassesPendentes() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [servicos, setServicos] = useState<ServicoAtendimento[]>([]);

  const [profissionalId, setProfissionalId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [dataInicio, setDataInicio] = useState(primeiroDiaMes);
  const [dataFim, setDataFim] = useState(hojeIso());

  const [filtrosAplicados, setFiltrosAplicados] = useState({
    profissionalId: '',
    procedimentoId: '',
    dataInicio: primeiroDiaMes(),
    dataFim: hojeIso(),
  });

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

      const [resultadoProfissionais, resultadoProcedimentos] =
        await Promise.allSettled([
          api.get<Profissional[]>('/professionals/getall-professionals'),
          listarProcedimentos(),
        ]);

      if (!ativo) return;

      if (resultadoProfissionais.status === 'fulfilled') {
        setProfissionais(
          resultadoProfissionais.value.filter((p) => p.ativo),
        );
      }

      if (resultadoProcedimentos.status === 'fulfilled') {
        setProcedimentos(
          resultadoProcedimentos.value.filter((p) => p.ativo),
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

        const servicosFiltrados = resultado.servicos.filter((servico) => {
          const repassePendente = servico.statusRepasse === 'PENDENTE';
          const naoCancelado = !servico.cancelado;

          const procedimentoCorreto =
            !filtrosAplicados.procedimentoId ||
            servico.procedure.id === filtrosAplicados.procedimentoId;

          return (
            repassePendente &&
            naoCancelado &&
            procedimentoCorreto
          );
        });

        setServicos(servicosFiltrados);
      } catch (erroConsulta) {
        if (!ativo) return;

        setServicos([]);
        setErroServicos(
          erroConsulta instanceof Error
            ? erroConsulta.message
            : 'Não foi possível consultar os repasses pendentes.',
        );
      } finally {
        if (ativo) {
          setCarregandoServicos(false);
        }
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

    setFiltrosAplicados({
      profissionalId: '',
      procedimentoId: '',
      dataInicio: '',
      dataFim: '',
    });
  }

  function aplicarFiltros() {
    setFiltrosAplicados({
      profissionalId,
      procedimentoId,
      dataInicio,
      dataFim,
    });
  }

  return (
    <Layout
      title="Repasses pendentes"
      subtitle="Repasses a serem feitos aos dentistas"
    >
      <div className="card repasses-filtros">
        <h2>Filtros</h2>

        <div className="repasses-filtros-grid">
          <div className="repasses-campo">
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
              onChange={(e) => setDataInicio(e.target.value)}
            />
          </div>

          <div className="repasses-campo">
            <label htmlFor="dataFim">Até</label>
            <input
              id="dataFim"
              type="date"
              value={dataFim}
              onChange={(e) => setDataFim(e.target.value)}
            />
          </div>

          <div className="repasses-campo">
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
            <button
              type="button"
              className="repasses-btn-limpar"
              onClick={limparFiltros}
            >
              Limpar
            </button>

            <button
              type="button"
              className="repasses-btn-aplicar"
              onClick={aplicarFiltros}
            >
              Aplicar filtros
            </button>
          </div>
        </div>

      </div>

      <div className="repasses-avisos">
        {erroFiltros && (
          <AlertaErro mensagem={erroFiltros} onTentarNovamente={() => setTentativaFiltros((n) => n + 1)} />
        )}

        {intervaloInvalido && (
          <AlertaErro mensagem="A data inicial deve ser anterior ou igual à data final." />
        )}
      </div>

      <div className="report-table-wrap" style={{ marginTop: 16 }}>
        <table className="report-table" aria-busy={carregandoTabela}>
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
            {carregandoTabela && <LinhasCarregando colunas={11} />}

            {!carregandoTabela && servicosVisiveis.map((servico) => (
              <tr key={servico.id}>
                <td>{servico.professional.nome}</td>
                <td>{servico.procedure.nome}</td>
                <td>{servico.pacienteNome}</td>
                <td>{servico.pacienteTipo}</td>
                <td>{servico.formaPagamento}</td>
                <td>{moeda(servico.valorBruto)}</td>
                <td>
                  {servico.taxaDesconto.toLocaleString('pt-BR')}%
                </td>
                <td>
                  {moeda(servico.valorBruto - servico.valorLiquido)}
                </td>
                <td>{moeda(servico.valorProfissional)}</td>
                <td>{dataBr(servico.dataAtendimento)}</td>
                <td>Pendente</td>
              </tr>
            ))}

            {!carregandoTabela && !erroServicos && servicosVisiveis.length === 0 && (
              <LinhaVazia
                colunas={11}
                icone={<CheckCircleIcon />}
                titulo={intervaloInvalido ? 'Período inválido' : 'Nenhum repasse pendente'}
                descricao={
                  intervaloInvalido
                    ? 'Corrija as datas do filtro para consultar os repasses.'
                    : 'Não há repasses a pagar para os filtros selecionados.'
                }
              />
            )}

            {!carregandoTabela && erroServicos && !intervaloInvalido && (
              <LinhaErro
                colunas={11}
                titulo="Não foi possível carregar os repasses"
                mensagem={erroServicos}
                onTentarNovamente={() => setTentativaServicos((n) => n + 1)}
              />
            )}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
