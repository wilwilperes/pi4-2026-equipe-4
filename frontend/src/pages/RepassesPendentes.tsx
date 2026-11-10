import { useEffect, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import { AlertaErro, LinhaErro, LinhasCarregando, LinhaVazia } from '../components/EstadosTela';
import { CheckCircleIcon } from '../components/icons';
import Layout from '../components/Layout';
import { useToast } from '../context/ToastContext';
import { api, ApiError } from '../services/api';
import { mensagemErro } from '../services/comum';
import {
  listarRepassesPendentes,
  quitarRepasse,
  type ServicoAtendimento,
} from '../services/servicos';
import { listarProcedimentos } from '../services/procedimentos';
import type { Procedimento, Profissional } from '../types';

function hojeBr(): string {
  return new Date().toLocaleDateString('pt-BR');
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
  const toast = useToast();
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [servicos, setServicos] = useState<ServicoAtendimento[]>([]);

  const [profissionalId, setProfissionalId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');

  const [filtrosAplicados, setFiltrosAplicados] = useState({
    profissionalId: '',
    procedimentoId: '',
    dataInicio: '',
    dataFim: '',
  });

  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);
  const [confirmarQuitacao, setConfirmarQuitacao] = useState(false);
  const [quitando, setQuitando] = useState(false);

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

  const selecionado = carregandoTabela
    ? undefined
    : servicosVisiveis.find((servico) => servico.id === selecionadoId);

  async function quitar() {
    if (!selecionado) return;
    setQuitando(true);
    try {
      await quitarRepasse(selecionado.id);
      setServicos((lista) => lista.filter((servico) => servico.id !== selecionado.id));
      setSelecionadoId(null);
      toast.sucesso(
        `Repasse de ${moeda(selecionado.valorProfissional)} para ${selecionado.professional.nome} quitado com sucesso.`,
      );
    } catch (e) {
      toast.erro(mensagemErro(e, 'quitar o repasse'));
      if (e instanceof ApiError && (e.status === 404 || e.status === 422)) {
        setSelecionadoId(null);
        setTentativaServicos((n) => n + 1);
      }
    } finally {
      setQuitando(false);
      setConfirmarQuitacao(false);
    }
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
              <th className="repasse-sel">
                <span className="sr-only">Selecionar</span>
              </th>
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
            {carregandoTabela && <LinhasCarregando colunas={12} />}

            {!carregandoTabela && servicosVisiveis.map((servico) => (
              <tr
                key={servico.id}
                className={'repasse-linha' + (servico.id === selecionadoId ? ' selecionado' : '')}
                onClick={() => setSelecionadoId(servico.id)}
              >
                <td className="repasse-sel">
                  <input
                    type="radio"
                    name="repasse-selecionado"
                    checked={servico.id === selecionadoId}
                    onChange={() => setSelecionadoId(servico.id)}
                    aria-label={`Selecionar repasse de ${servico.professional.nome}, ${servico.procedure.nome}, ${dataBr(servico.dataAtendimento)}`}
                  />
                </td>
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
                colunas={12}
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
                colunas={12}
                titulo="Não foi possível carregar os repasses"
                mensagem={erroServicos}
                onTentarNovamente={() => setTentativaServicos((n) => n + 1)}
              />
            )}
          </tbody>
        </table>
      </div>

      <div className="repasses-quitar" aria-live="polite">
        <p className="repasses-quitar-info">
          {selecionado ? (
            <>
              <b>{selecionado.professional.nome}</b> · {selecionado.procedure.nome} ·{' '}
              {dataBr(selecionado.dataAtendimento)} · Repasse de <b>{moeda(selecionado.valorProfissional)}</b>
            </>
          ) : (
            'Nenhum repasse selecionado'
          )}
        </p>
        <button
          type="button"
          className="repasses-btn-aplicar"
          disabled={!selecionado || quitando}
          onClick={() => setConfirmarQuitacao(true)}
        >
          {quitando ? 'Quitando…' : 'Quitar repasse'}
        </button>
      </div>

      <ConfirmDialog
        aberto={confirmarQuitacao && Boolean(selecionado)}
        titulo="Quitar repasse?"
        tipo="aviso"
        confirmarLabel="Sim, quitar"
        processando={quitando}
        processandoLabel="Quitando…"
        onConfirmar={quitar}
        onCancelar={() => setConfirmarQuitacao(false)}
      >
        <p>
          O repasse de <b>{selecionado && moeda(selecionado.valorProfissional)}</b> para{' '}
          <b>{selecionado?.professional.nome}</b>, referente a {selecionado?.procedure.nome} em{' '}
          {selecionado && dataBr(selecionado.dataAtendimento)}, será marcado como <b>pago</b> com a data de hoje (
          {hojeBr()}).
        </p>
        <p>Depois de quitado, o repasse sai desta lista e só pode ser alterado por estorno.</p>
      </ConfirmDialog>
    </Layout>
  );
}
