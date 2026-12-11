import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertaErro } from '../components/EstadosTela';
import Layout from '../components/Layout';
import { ApiError } from '../services/api';
import { listarDentistas } from '../services/dentistas';
import { consultarFechamentoDiario, type FechamentoDiario as Fechamento } from '../services/relatorios';
import { formatarMoeda as moeda } from '../services/servicos';
import type { Profissional } from '../types';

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

export default function FechamentoDiario() {
  const hoje = useMemo(() => dataLocal(new Date()), []);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [erroProfissionais, setErroProfissionais] = useState<string | null>(null);
  const [profissionalId, setProfissionalId] = useState('');
  const [data, setData] = useState(hoje);

  const [fechamento, setFechamento] = useState<Fechamento | null>(null);
  const [dentistaConsultado, setDentistaConsultado] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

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

  async function consultar(event: FormEvent) {
    event.preventDefault();
    if (!profissionalId || !data) return;
    setCarregando(true);
    setErro(null);
    try {
      const resultado = await consultarFechamentoDiario(dataBr(data), profissionalId);
      setFechamento(resultado);
      setDentistaConsultado(
        resultado.profissional.nome ?? profissionais.find((p) => p.id === profissionalId)?.nome ?? '',
      );
    } catch (e) {
      setFechamento(null);
      setErro(e instanceof ApiError ? e.message : 'Não foi possível gerar o fechamento diário.');
    } finally {
      setCarregando(false);
    }
  }

  function exportarPdf() {
    const tituloOriginal = document.title;
    document.title = `Fechamento diário - ${dentistaConsultado} - ${fechamento?.data.replace(/\//g, '-')}`;
    window.print();
    document.title = tituloOriginal;
  }

  const semAtendimentos = fechamento !== null && fechamento.quantidadeAtendimentos === 0;

  return (
    <Layout title="Fechamento diário" subtitle="Resumo diário individual por dentista">
      <div className="report-page">
        <form className="report-filter-card fechamento-filtro" onSubmit={consultar}>
          <h2>Selecione o dentista e a data</h2>
          <div className="report-filter-fields">
            <label className="report-field" htmlFor="fechamento-dentista">
              <span>Dentista</span>
              <select
                id="fechamento-dentista"
                value={profissionalId}
                onChange={(event) => setProfissionalId(event.target.value)}
                required
              >
                <option value="">Selecione um dentista</option>
                {profissionais.map((profissional) => (
                  <option key={profissional.id} value={profissional.id}>
                    {profissional.nome}
                    {profissional.ativo ? '' : ' (desativado)'}
                  </option>
                ))}
              </select>
            </label>
            <label className="report-field" htmlFor="fechamento-data">
              <span>Data</span>
              <input
                id="fechamento-data"
                type="date"
                value={data}
                onChange={(event) => setData(event.target.value)}
                required
              />
            </label>
          </div>
          <div className="fechamento-acoes">
            <button type="submit" className="relatorio-envio-btn" disabled={!profissionalId || !data || carregando}>
              {carregando ? 'Consultando…' : 'Consultar fechamento'}
            </button>
          </div>
        </form>

        {erroProfissionais && <AlertaErro mensagem={erroProfissionais} />}
        {erro && <AlertaErro mensagem={erro} />}

        {fechamento && (
          <section className="fechamento-resultado" aria-label="Fechamento diário">
            <header className="fechamento-cabecalho">
              <div>
                <p className="fechamento-clinica">Centro Clínico Integrare</p>
                <h2>Fechamento diário</h2>
              </div>
              <dl>
                <div>
                  <dt>Dentista</dt>
                  <dd>{dentistaConsultado || '—'}</dd>
                </div>
                <div>
                  <dt>Data</dt>
                  <dd>{fechamento.data}</dd>
                </div>
              </dl>
            </header>

            <div className="report-summary">
              <article className="report-total">
                <span>Atendimentos realizados</span>
                <strong>{fechamento.quantidadeAtendimentos}</strong>
              </article>
              <article className="report-total">
                <span>Total gerado</span>
                <strong>{moeda(fechamento.totalGerado)}</strong>
              </article>
              <article className="report-total">
                <span>Valor líquido a repassar</span>
                <strong>{moeda(fechamento.valorLiquidoRepasse)}</strong>
              </article>
            </div>

            {semAtendimentos && (
              <p className="report-empty fechamento-vazio">
                {fechamento.mensagem ?? 'Não existem atendimentos deste dentista na data selecionada.'}
              </p>
            )}

            {!semAtendimentos && (
              <div className="report-table-wrap fechamento-lista">
                <table className="report-table fechamento-tabela">
                  <thead>
                    <tr>
                      <th>Procedimento</th>
                      <th>Paciente</th>
                      <th>Valor do serviço</th>
                      <th>Repasse ao dentista</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fechamento.atendimentos.map((atendimento) => (
                      <tr key={atendimento.id}>
                        <td>{atendimento.procedimento}</td>
                        <td>{atendimento.paciente}</td>
                        <td>{moeda(atendimento.valorServico)}</td>
                        <td>{moeda(atendimento.valorRepasse)}</td>
                      </tr>
                    ))}
                    <tr className="report-grand-total">
                      <td>Total do dia</td>
                      <td>{fechamento.quantidadeAtendimentos} atendimento(s)</td>
                      <td>{moeda(fechamento.totalGerado)}</td>
                      <td>{moeda(fechamento.valorLiquidoRepasse)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            <p className="fechamento-rodape">
              Repasses estornados não entram no valor líquido a repassar. Gerado em{' '}
              {new Date().toLocaleString('pt-BR')}.
            </p>

            <div className="fechamento-acoes fechamento-nao-imprimir">
              <button type="button" className="relatorio-envio-btn" onClick={exportarPdf}>
                Exportar PDF
              </button>
              <small>Na janela que abrir, escolha “Salvar como PDF” como destino.</small>
            </div>
          </section>
        )}
      </div>
    </Layout>
  );
}
