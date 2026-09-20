import Layout from '../components/Layout';
import { MOCK_SERVICOS } from '../data/mockData';

function formatMoney(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function Dashboard() {
  const servicos = MOCK_SERVICOS;

  const totalClinica = servicos.reduce((acc, s) => acc + s.valorClinica, 0);
  const totalMedicos = servicos.reduce((acc, s) => acc + s.valorMedico, 0);
  const pendentes = servicos.filter((s) => s.statusRepasse === 'PENDENTE');
  const totalPendente = pendentes.reduce((acc, s) => acc + s.valorMedico, 0);

  const porMedico = new Map<string, { nome: string; clinica: number; medico: number; qtd: number }>();
  servicos.forEach((s) => {
    const atual = porMedico.get(s.medicoId) ?? { nome: s.medicoNome, clinica: 0, medico: 0, qtd: 0 };
    atual.clinica += s.valorClinica;
    atual.medico += s.valorMedico;
    atual.qtd += 1;
    porMedico.set(s.medicoId, atual);
  });
  const ranking = [...porMedico.values()].sort((a, b) => b.clinica - a.clinica);

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h1 className="page-title">Painel financeiro</h1>
          <p className="page-desc">Dados de exemplo (mock) para navegação da Sprint 1</p>
        </div>
      </div>

      <div className="grid grid-3">
        <div className="stat-card">
          <div className="stat-accent" />
          <div className="stat-label">Total da clínica</div>
          <div className="stat-value">{formatMoney(totalClinica)}</div>
          <div className="stat-sub">{servicos.length} serviço(s) registrado(s)</div>
        </div>
        <div className="stat-card">
          <div className="stat-accent" />
          <div className="stat-label">Total em repasses</div>
          <div className="stat-value">{formatMoney(totalMedicos)}</div>
          <div className="stat-sub">valores destinados aos médicos</div>
        </div>
        <div className="stat-card">
          <div className="stat-accent" />
          <div className="stat-label">Repasses pendentes</div>
          <div className="stat-value">{formatMoney(totalPendente)}</div>
          <div className="stat-sub">{pendentes.length} serviço(s) a pagar</div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <h3 className="card-title">Desempenho por médico</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Médico</th>
                <th>Atendimentos</th>
                <th>Valor clínica</th>
                <th>Valor médico</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((r) => (
                <tr key={r.nome}>
                  <td>{r.nome}</td>
                  <td>{r.qtd}</td>
                  <td>{formatMoney(r.clinica)}</td>
                  <td>{formatMoney(r.medico)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
