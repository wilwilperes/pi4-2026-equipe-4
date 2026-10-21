import { useMemo, useState } from 'react';
import Layout from '../components/Layout';
import { MOCK_SERVICOS } from '../data/mockData';
import type { Servico } from '../types';

type Periodo = '7' | '30' | '90' | 'mes' | 'personalizado';
type TipoRelatorio = 'detalhado' | 'resumido';

interface LinhaResumo {
  id: string;
  dentista: string;
  procedimentos: number;
  valorBruto: number;
  descontos: number;
  repasse: number;
  clinica: number;
}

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

function moeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function subtrairDias(data: Date, quantidade: number): Date {
  const resultado = new Date(data);
  resultado.setDate(resultado.getDate() - quantidade);
  return resultado;
}

function formatarStatus(status: Servico['statusRepasse']): string {
  if (status === 'PAGO') return 'Pago';
  if (status === 'ESTORNADO') return 'Estornado';
  return 'Pendente';
}

function totalizar(servicos: Servico[]) {
  return servicos.reduce(
    (totais, servico) => ({
      valorBruto: totais.valorBruto + servico.valorBruto,
      descontos: totais.descontos + servico.valorBruto - servico.valorLiquido,
      repasse: totais.repasse + servico.valorMedico,
      clinica: totais.clinica + servico.valorClinica,
    }),
    { valorBruto: 0, descontos: 0, repasse: 0, clinica: 0 },
  );
}

function agruparPorDentista(servicos: Servico[]): LinhaResumo[] {
  const linhas = new Map<string, LinhaResumo>();
  for (const servico of servicos) {
    const linha = linhas.get(servico.medicoId) ?? {
      id: servico.medicoId,
      dentista: servico.medicoNome,
      procedimentos: 0,
      valorBruto: 0,
      descontos: 0,
      repasse: 0,
      clinica: 0,
    };
    linha.procedimentos += 1;
    linha.valorBruto += servico.valorBruto;
    linha.descontos += servico.valorBruto - servico.valorLiquido;
    linha.repasse += servico.valorMedico;
    linha.clinica += servico.valorClinica;
    linhas.set(servico.medicoId, linha);
  }
  return [...linhas.values()].sort((a, b) => a.dentista.localeCompare(b.dentista, 'pt-BR'));
}

export default function RelatorioPeriodo() {
  const hoje = useMemo(() => new Date(), []);
  const [periodo, setPeriodo] = useState<Periodo>('30');
  const [tipo, setTipo] = useState<TipoRelatorio>('detalhado');
  const [dataInicioPersonalizada, setDataInicioPersonalizada] = useState(() =>
    dataLocal(subtrairDias(hoje, 29)),
  );
  const [dataFimPersonalizada, setDataFimPersonalizada] = useState(() => dataLocal(hoje));

  const intervalo = useMemo(() => {
    if (periodo === 'personalizado') {
      return { inicio: dataInicioPersonalizada, fim: dataFimPersonalizada };
    }
    if (periodo === 'mes') {
      return {
        inicio: dataLocal(new Date(hoje.getFullYear(), hoje.getMonth(), 1)),
        fim: dataLocal(hoje),
      };
    }
    const dias = Number(periodo);
    return { inicio: dataLocal(subtrairDias(hoje, dias - 1)), fim: dataLocal(hoje) };
  }, [dataFimPersonalizada, dataInicioPersonalizada, hoje, periodo]);

  const intervaloInvalido =
    periodo === 'personalizado' &&
    (!intervalo.inicio || !intervalo.fim || intervalo.inicio > intervalo.fim);

  const servicos = useMemo(() => {
    if (intervaloInvalido) return [];
    return MOCK_SERVICOS
      .filter((servico) => servico.data >= intervalo.inicio && servico.data <= intervalo.fim)
      .sort((a, b) => b.data.localeCompare(a.data) || a.medicoNome.localeCompare(b.medicoNome, 'pt-BR'));
  }, [intervalo.fim, intervalo.inicio, intervaloInvalido]);

  const totais = useMemo(() => totalizar(servicos), [servicos]);
  const resumo = useMemo(() => agruparPorDentista(servicos), [servicos]);

  return (
    <Layout title="Relatório por período" subtitle="Gere relatórios por período">
      <div className="report-page">
        <section className="report-filter-card" aria-labelledby="report-filter-title">
          <h2 id="report-filter-title">Selecione o período</h2>
          <div className="report-filter-fields">
            <label className="report-field" htmlFor="report-period">
              <span>Período</span>
              <select
                id="report-period"
                value={periodo}
                onChange={(event) => setPeriodo(event.target.value as Periodo)}
              >
                <option value="7">Últimos 7 dias</option>
                <option value="30">Últimos 30 dias</option>
                <option value="90">Últimos 90 dias</option>
                <option value="mes">Mês atual</option>
                <option value="personalizado">Período personalizado</option>
              </select>
            </label>
            <label className="report-field" htmlFor="report-type">
              <span>Tipo de relatório</span>
              <select
                id="report-type"
                value={tipo}
                onChange={(event) => setTipo(event.target.value as TipoRelatorio)}
              >
                <option value="detalhado">Detalhado</option>
                <option value="resumido">Resumido por dentista</option>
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
        </section>

        <p className="report-demo-notice" role="status">
          Relatório demonstrativo com dados de exemplo. A API atual não disponibiliza consulta de atendimentos por período.
        </p>

        {intervaloInvalido && (
          <div className="proc-alert" role="alert">
            A data inicial deve ser anterior ou igual à data final.
          </div>
        )}

        <section className="report-summary" aria-label="Totais do período">
          <article className="report-total">
            <span>Atendimentos</span>
            <strong>{servicos.length}</strong>
          </article>
          <article className="report-total">
            <span>Valor bruto</span>
            <strong>{moeda(totais.valorBruto)}</strong>
          </article>
          <article className="report-total">
            <span>Descontos</span>
            <strong>{moeda(totais.descontos)}</strong>
          </article>
          <article className="report-total">
            <span>Repasse aos dentistas</span>
            <strong>{moeda(totais.repasse)}</strong>
          </article>
        </section>

        <div className="report-period-label" aria-live="polite">
          Período: {intervalo.inicio ? dataBr(intervalo.inicio) : '—'} a {intervalo.fim ? dataBr(intervalo.fim) : '—'}
        </div>

        {tipo === 'detalhado' ? (
          <div className="report-table-wrap">
            <table className="report-table">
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
                {servicos.map((servico) => (
                  <tr key={servico.id}>
                    <td title={servico.medicoNome}>{servico.medicoNome}</td>
                    <td title={servico.procedimentoNome}>{servico.procedimentoNome}</td>
                    <td title={servico.pacienteNome}>{servico.pacienteNome}</td>
                    <td>{servico.pacienteTipo}</td>
                    <td>{servico.formaPagamento}</td>
                    <td>{moeda(servico.valorBruto)}</td>
                    <td>{servico.percentualAplicado}%</td>
                    <td>{moeda(servico.valorBruto - servico.valorLiquido)}</td>
                    <td>{moeda(servico.valorMedico)}</td>
                    <td>{dataBr(servico.data)}</td>
                    <td>
                      <span className={`report-status ${servico.statusRepasse.toLowerCase()}`}>
                        {formatarStatus(servico.statusRepasse)}
                      </span>
                    </td>
                  </tr>
                ))}
                {servicos.length === 0 && (
                  <tr>
                    <td colSpan={11} className="report-empty">
                      Nenhum procedimento informado para o período selecionado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="report-table-wrap">
            <table className="report-table report-summary-table">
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
                {resumo.map((linha) => (
                  <tr key={linha.id}>
                    <td>{linha.dentista}</td>
                    <td>{linha.procedimentos}</td>
                    <td>{moeda(linha.valorBruto)}</td>
                    <td>{moeda(linha.descontos)}</td>
                    <td>{moeda(linha.repasse)}</td>
                    <td>{moeda(linha.clinica)}</td>
                  </tr>
                ))}
                {resumo.length === 0 && (
                  <tr>
                    <td colSpan={6} className="report-empty">
                      Nenhum procedimento informado para o período selecionado.
                    </td>
                  </tr>
                )}
                {resumo.length > 0 && (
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
