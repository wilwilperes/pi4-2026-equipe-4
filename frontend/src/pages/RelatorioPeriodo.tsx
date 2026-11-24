import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import EnvioRelatorioModal from '../components/EnvioRelatorioModal';
import { AlertaErro, LinhaErro, LinhasCarregando } from '../components/EstadosTela';
import { MailIcon } from '../components/icons';
import Layout from '../components/Layout';
import { ApiError } from '../services/api';
import { listarDentistas } from '../services/dentistas';
import { gerarRelatorioFinanceiro, type RelatorioFinanceiro } from '../services/relatorios';
import {
  formatarMoeda as moeda,
  ROTULO_FORMA_PAGAMENTO_CURTO,
  ROTULO_STATUS_REPASSE,
  ROTULO_TIPO_PACIENTE,
  type ServicoAtendimento,
} from '../services/servicos';
import type { Profissional } from '../types';

type Periodo = '7' | '30' | '90' | 'mes' | 'personalizado';
type TipoRelatorio = 'detalhado' | 'resumido';

interface Totais {
  valorBruto: number;
  descontos: number;
  repasse: number;
  clinica: number;
}

interface LinhaResumo extends Totais {
  id: string;
  dentista: string;
  procedimentos: number;
}

const TOTAIS_ZERADOS: Totais = { valorBruto: 0, descontos: 0, repasse: 0, clinica: 0 };

function dataLocal(data: Date): string {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function dataBr(data: string): string {
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

function subtrairDias(data: Date, quantidade: number): Date {
  const resultado = new Date(data);
  resultado.setDate(resultado.getDate() - quantidade);
  return resultado;
}

function somar(totais: Totais, servico: ServicoAtendimento): Totais {
  const estornado = servico.statusRepasse === 'ESTORNADO';
  return {
    valorBruto: totais.valorBruto + servico.valorBruto,
    descontos: totais.descontos + servico.valorBruto - servico.valorLiquido,
    repasse: totais.repasse + (estornado ? 0 : servico.valorProfissional),
    clinica: totais.clinica + servico.valorClinica + (estornado ? servico.valorProfissional : 0),
  };
}

function agruparPorDentista(servicos: ServicoAtendimento[]): LinhaResumo[] {
  const linhas = new Map<string, LinhaResumo>();
  for (const servico of servicos) {
    const atual = linhas.get(servico.professional.id) ?? {
      id: servico.professional.id,
      dentista: servico.professional.nome,
      procedimentos: 0,
      ...TOTAIS_ZERADOS,
    };
    linhas.set(servico.professional.id, {
      ...atual,
      ...somar(atual, servico),
      procedimentos: atual.procedimentos + 1,
    });
  }
  return [...linhas.values()].sort((a, b) => a.dentista.localeCompare(b.dentista, 'pt-BR'));
}

export default function RelatorioPeriodo() {
  const navigate = useNavigate();
  const hoje = useMemo(() => new Date(), []);
  const [periodo, setPeriodo] = useState<Periodo>('30');
  const [tipo, setTipo] = useState<TipoRelatorio>('detalhado');
  const [profissionalId, setProfissionalId] = useState('');
  const [dataInicioPersonalizada, setDataInicioPersonalizada] = useState(() => dataLocal(subtrairDias(hoje, 29)));
  const [dataFimPersonalizada, setDataFimPersonalizada] = useState(() => dataLocal(hoje));

  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [erroProfissionais, setErroProfissionais] = useState<string | null>(null);
  const [relatorio, setRelatorio] = useState<RelatorioFinanceiro | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [enviandoRelatorio, setEnviandoRelatorio] = useState(false);

  const intervalo = useMemo(() => {
    if (periodo === 'personalizado') {
      return { inicio: dataInicioPersonalizada, fim: dataFimPersonalizada };
    }
    if (periodo === 'mes') {
      return { inicio: dataLocal(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), fim: dataLocal(hoje) };
    }
    return { inicio: dataLocal(subtrairDias(hoje, Number(periodo) - 1)), fim: dataLocal(hoje) };
  }, [dataFimPersonalizada, dataInicioPersonalizada, hoje, periodo]);

  const intervaloInvalido = !intervalo.inicio || !intervalo.fim || intervalo.inicio > intervalo.fim;

  useEffect(() => {
    let ativo = true;
    listarDentistas()
      .then((lista) => {
        if (ativo) setProfissionais([...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
      })
      .catch(() => {
        if (ativo) setErroProfissionais('Não foi possível carregar a lista de dentistas.');
      });
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    if (intervaloInvalido) return;
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro(null);
      try {
        const resultado = await gerarRelatorioFinanceiro({
          inicio: dataBr(intervalo.inicio),
          fim: dataBr(intervalo.fim),
          profissionalId: profissionalId || undefined,
        });
        if (ativo) setRelatorio(resultado);
      } catch (e) {
        if (!ativo) return;
        setRelatorio(null);
        setErro(e instanceof ApiError ? e.message : 'Não foi possível gerar o relatório.');
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [intervalo.inicio, intervalo.fim, intervaloInvalido, profissionalId, tentativa]);

  const servicos = useMemo(
    () => (intervaloInvalido || erro ? [] : (relatorio?.servicos ?? [])),
    [erro, intervaloInvalido, relatorio],
  );
  const totais = useMemo(() => servicos.reduce(somar, TOTAIS_ZERADOS), [servicos]);
  const resumo = useMemo(() => agruparPorDentista(servicos), [servicos]);
  const carregandoTabela = carregando && !intervaloInvalido;
  const mostrarTotais = !carregandoTabela && relatorio !== null && !erro && !intervaloInvalido;

  function abrir(servico: ServicoAtendimento) {
    navigate(`/relatorio-periodo/${servico.id}`, { state: { servico } });
  }

  function abrirPeloTeclado(event: KeyboardEvent<HTMLTableRowElement>, servico: ServicoAtendimento) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      abrir(servico);
    }
  }

  const dentistaSelecionado = profissionais.find((p) => p.id === profissionalId);
  const motivoSemEnvio = !dentistaSelecionado
    ? 'Selecione um dentista para enviar o relatório por e-mail'
    : !dentistaSelecionado.ativo
      ? 'Dentistas desativados não recebem relatório'
      : intervaloInvalido
        ? 'Corrija o período para enviar o relatório'
        : null;

  const mensagemVazia = intervaloInvalido
    ? 'Corrija as datas para gerar o relatório.'
    : 'Nenhum procedimento informado para o período selecionado.';

  return (
    <Layout title="Relatório por período" subtitle="Gere relatórios por período">
      <div className="report-page">
        <section className="report-filter-card" aria-labelledby="report-filter-title">
          <h2 id="report-filter-title">Selecione o período</h2>
          <div className="report-filter-fields relatorio-filter-fields">
            <label className="report-field" htmlFor="report-period">
              <span>Período</span>
              <select id="report-period" value={periodo} onChange={(event) => setPeriodo(event.target.value as Periodo)}>
                <option value="7">Últimos 7 dias</option>
                <option value="30">Últimos 30 dias</option>
                <option value="90">Últimos 90 dias</option>
                <option value="mes">Mês atual</option>
                <option value="personalizado">Período personalizado</option>
              </select>
            </label>
            <label className="report-field" htmlFor="report-type">
              <span>Tipo de relatório</span>
              <select id="report-type" value={tipo} onChange={(event) => setTipo(event.target.value as TipoRelatorio)}>
                <option value="detalhado">Detalhado</option>
                <option value="resumido">Resumido por dentista</option>
              </select>
            </label>
            <label className="report-field" htmlFor="report-dentista">
              <span>Dentista</span>
              <select
                id="report-dentista"
                value={profissionalId}
                onChange={(event) => setProfissionalId(event.target.value)}
              >
                <option value="">Todos os dentistas</option>
                {profissionais.map((profissional) => (
                  <option key={profissional.id} value={profissional.id}>
                    {profissional.nome}
                    {profissional.ativo ? '' : ' (desativado)'}
                  </option>
                ))}
              </select>
            </label>
            {periodo === 'personalizado' && (
              <>
                <label className="report-field" htmlFor="report-start">
                  <span>Data inicial</span>
                  <input
                    id="report-start"
                    type="date"
                    value={dataInicioPersonalizada}
                    max={dataFimPersonalizada || undefined}
                    onChange={(event) => setDataInicioPersonalizada(event.target.value)}
                  />
                </label>
                <label className="report-field" htmlFor="report-end">
                  <span>Data final</span>
                  <input
                    id="report-end"
                    type="date"
                    value={dataFimPersonalizada}
                    min={dataInicioPersonalizada || undefined}
                    onChange={(event) => setDataFimPersonalizada(event.target.value)}
                  />
                </label>
              </>
            )}
          </div>
          <div className="relatorio-envio">
            <button
              type="button"
              className="relatorio-envio-btn"
              disabled={Boolean(motivoSemEnvio)}
              title={motivoSemEnvio ?? undefined}
              onClick={() => setEnviandoRelatorio(true)}
            >
              <MailIcon />
              Enviar por e-mail
            </button>
            {motivoSemEnvio && <small>{motivoSemEnvio}.</small>}
          </div>
        </section>

        {enviandoRelatorio && dentistaSelecionado && (
          <EnvioRelatorioModal
            dentista={dentistaSelecionado}
            periodoInicial={intervalo}
            onFechar={() => setEnviandoRelatorio(false)}
          />
        )}

        {erroProfissionais && <AlertaErro mensagem={erroProfissionais} />}

        {intervaloInvalido && periodo === 'personalizado' && (
          <AlertaErro mensagem="Informe as duas datas, com a data inicial anterior ou igual à data final." />
        )}

        <section className="report-summary" aria-label="Totais do período" aria-busy={carregandoTabela}>
          <article className="report-total">
            <span>Atendimentos</span>
            <strong>{mostrarTotais ? relatorio.quantidadeServicos : '—'}</strong>
          </article>
          <article className="report-total">
            <span>Valor bruto</span>
            <strong>{mostrarTotais ? moeda(totais.valorBruto) : '—'}</strong>
          </article>
          <article className="report-total">
            <span>Descontos</span>
            <strong>{mostrarTotais ? moeda(totais.descontos) : '—'}</strong>
          </article>
          <article className="report-total">
            <span>Repasse aos dentistas</span>
            <strong>{mostrarTotais ? moeda(relatorio.totalProfissionais) : '—'}</strong>
          </article>
        </section>

        <div className="report-period-label" aria-live="polite">
          Período: {intervalo.inicio ? dataBr(intervalo.inicio) : '—'} a {intervalo.fim ? dataBr(intervalo.fim) : '—'}
          {mostrarTotais && (
            <>
              {' '}
              · Repasses pagos {moeda(relatorio.totalRepassesPagos)} · Pendentes{' '}
              {moeda(relatorio.totalRepassesPendentes)} · Clínica {moeda(relatorio.totalClinica)}
            </>
          )}
        </div>

        {tipo === 'detalhado' ? (
          <div className="report-table-wrap">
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

                {!carregandoTabela &&
                  servicos.map((servico) => (
                    <tr
                      key={servico.id}
                      className="clickable-row"
                      tabIndex={0}
                      onClick={() => abrir(servico)}
                      onKeyDown={(event) => abrirPeloTeclado(event, servico)}
                      aria-label={`Abrir serviço de ${servico.pacienteNome} com ${servico.professional.nome} em ${servico.dataAtendimento}`}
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
                      <td>{servico.dataAtendimento}</td>
                      <td>
                        <span className={`report-status ${servico.statusRepasse.toLowerCase()}`}>
                          {ROTULO_STATUS_REPASSE[servico.statusRepasse]}
                        </span>
                      </td>
                    </tr>
                  ))}

                {!carregandoTabela && !erro && servicos.length === 0 && (
                  <tr>
                    <td colSpan={11} className="report-empty">
                      {mensagemVazia}
                    </td>
                  </tr>
                )}

                {!carregandoTabela && erro && !intervaloInvalido && (
                  <LinhaErro
                    colunas={11}
                    titulo="Não foi possível gerar o relatório"
                    mensagem={erro}
                    onTentarNovamente={() => setTentativa((n) => n + 1)}
                  />
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="report-table-wrap">
            <table className="report-table report-summary-table" aria-busy={carregandoTabela}>
              <thead>
                <tr>
                  <th>Dentista</th>
                  <th>Atendimentos</th>
                  <th>Valor bruto</th>
                  <th>Descontos</th>
                  <th>Repasse</th>
                  <th>Clínica</th>
                </tr>
              </thead>
              <tbody>
                {carregandoTabela && <LinhasCarregando colunas={6} linhas={3} />}

                {!carregandoTabela &&
                  resumo.map((linha) => (
                    <tr key={linha.id}>
                      <td>{linha.dentista}</td>
                      <td>{linha.procedimentos}</td>
                      <td>{moeda(linha.valorBruto)}</td>
                      <td>{moeda(linha.descontos)}</td>
                      <td>{moeda(linha.repasse)}</td>
                      <td>{moeda(linha.clinica)}</td>
                    </tr>
                  ))}

                {!carregandoTabela && !erro && resumo.length === 0 && (
                  <tr>
                    <td colSpan={6} className="report-empty">
                      {mensagemVazia}
                    </td>
                  </tr>
                )}

                {!carregandoTabela && erro && !intervaloInvalido && (
                  <LinhaErro
                    colunas={6}
                    titulo="Não foi possível gerar o relatório"
                    mensagem={erro}
                    onTentarNovamente={() => setTentativa((n) => n + 1)}
                  />
                )}

                {!carregandoTabela && resumo.length > 0 && (
                  <tr className="report-grand-total">
                    <td>Total do período</td>
                    <td>{servicos.length}</td>
                    <td>{moeda(totais.valorBruto)}</td>
                    <td>{moeda(totais.descontos)}</td>
                    <td>{moeda(totais.repasse)}</td>
                    <td>{moeda(totais.clinica)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
