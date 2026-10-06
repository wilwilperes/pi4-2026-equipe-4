import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import { MOCK_SERVICOS } from '../data/mockData';

function formatMoney(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function HistoryIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9.5 24A14.5 14.5 0 1 0 14 13.5" />
      <path d="M8 8v8h8" />
    </svg>
  );
}

function ToothIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
      <path d="M24 9.5c-3-2.5-7.5-3.6-11-1.6-4.3 2.5-4.6 8.6-3 13.4 1 3 2.5 5.3 3.3 8.6.9 3.8 1 8.3 2.6 11.4.9 1.7 2.9 1.6 3.6-.2 1.3-3.2 1.4-8.3 4.5-8.3s3.2 5.1 4.5 8.3c.7 1.8 2.7 1.9 3.6.2 1.6-3.1 1.7-7.6 2.6-11.4.8-3.3 2.3-5.6 3.3-8.6 1.6-4.8 1.3-10.9-3-13.4-3.5-2-8-.9-11 1.6Z" />
    </svg>
  );
}

export default function Dashboard() {
  const servicos = MOCK_SERVICOS;

  const hoje = new Date();
  const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  const mesLabel = `${mesAtual.slice(5)}/${mesAtual.slice(0, 4)}`;

  const doMes = servicos.filter((s) => s.data.startsWith(mesAtual));
  const movimentacaoMensal = doMes.reduce((acc, s) => acc + s.valorBruto, 0);
  const repassesMensal = doMes.reduce((acc, s) => acc + s.valorMedico, 0);
  const valoresAReceber = servicos
    .filter((s) => s.statusPagamento !== 'PAGO')
    .reduce((acc, s) => acc + (s.valorLiquido - s.valorPago), 0);
  const pendentes = servicos.filter((s) => s.statusRepasse === 'PENDENTE');
  const totalPendente = pendentes.reduce((acc, s) => acc + s.valorMedico, 0);

  const porProfissional = new Map<string, { nome: string; qtd: number; ultimoProc: string; ultimaData: string }>();
  servicos.forEach((s) => {
    const atual = porProfissional.get(s.medicoId);
    if (!atual) {
      porProfissional.set(s.medicoId, { nome: s.medicoNome, qtd: 1, ultimoProc: s.procedimentoNome, ultimaData: s.data });
      return;
    }
    atual.qtd += 1;
    if (s.data > atual.ultimaData) {
      atual.ultimoProc = s.procedimentoNome;
      atual.ultimaData = s.data;
    }
  });
  const desempenho = [...porProfissional.values()].sort((a, b) => b.ultimaData.localeCompare(a.ultimaData));

  const stats = [
    { titulo: 'Movimentação Mensal', desc: `${doMes.length} serviço(s) registrados em ${mesLabel}`, valor: movimentacaoMensal },
    { titulo: 'Repasses Mensal', desc: 'Valor destinado aos colaboradores', valor: repassesMensal },
    { titulo: 'Valores a receber', desc: 'Valor a receber de pacientes', valor: valoresAReceber },
    { titulo: 'Repasses pendentes', desc: `${pendentes.length} serviço(s) a pagar`, valor: totalPendente },
  ];

  return (
    <Layout title="Painel financeiro" subtitle="Visão geral de todos os atendimentos registrados">
      <section className="dash-stats" aria-label="Indicadores">
        {stats.map((s) => (
          <article key={s.titulo} className="dash-stat">
            <h2 className="dash-stat-title">{s.titulo}</h2>
            <p className="dash-stat-desc">{s.desc}</p>
            <p className="dash-stat-value">{formatMoney(s.valor)}</p>
          </article>
        ))}
      </section>

      <section className="dash-actions" aria-label="Atalhos">
        <article className="dash-action">
          <span className="dash-action-icon">
            <HistoryIcon />
          </span>
          <div className="dash-action-body">
            <h2 className="dash-action-title">Histórico de procedimentos</h2>
            <Link to="/historico-servicos" className="dash-btn">
              Visualizar
            </Link>
          </div>
        </article>

        <article className="dash-action featured">
          <span className="dash-action-icon">
            <ToothIcon />
          </span>
          <div className="dash-action-body">
            <h2 className="dash-action-title">Calcular repasse do procedimento</h2>
            <Link to="/registrar-servico" className="dash-btn">
              Registrar
            </Link>
          </div>
        </article>
      </section>

      <section className="dash-table-card" aria-labelledby="desempenho-title">
        <header className="dash-table-head">
          <h2 id="desempenho-title" className="dash-table-title">
            Desempenho por profissional
          </h2>
          <p className="dash-table-desc">
            Visualização dos atendimentos e procedimentos realizados pelos profissionais.
          </p>
        </header>

        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Dentista responsável</th>
                <th className="num">Atendimentos</th>
                <th className="center">Último procedimento realizado</th>
                <th className="center">Data do último procedimento</th>
              </tr>
            </thead>
            <tbody>
              {desempenho.map((p) => (
                <tr key={p.nome}>
                  <td>{p.nome}</td>
                  <td className="num">{p.qtd}</td>
                  <td className="center">{p.ultimoProc}</td>
                  <td className="center">{formatDate(p.ultimaData)}</td>
                </tr>
              ))}
              {desempenho.length === 0 && (
                <tr>
                  <td colSpan={4} className="dash-empty">
                    Nenhum atendimento registrado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </Layout>
  );
}
