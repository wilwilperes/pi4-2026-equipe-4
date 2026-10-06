import Layout from '../components/Layout';

export default function RepassesPendentes() {
  return (
    <Layout>
      <div className="page">
        <div className="page-header">
          <div>
            <h1>Repasses Pendentes</h1>
            <p>Consulta e quitação de repasses de médicos.</p>
          </div>
        </div>

        <section className="low-fi-card">
          <h2>Filtros</h2>

          <div className="low-fi-form">
            <label>
              Médico
              <select>
                <option value="">Selecionar médico</option>
              </select>
            </label>
          </div>
        </section>

        <section className="low-fi-card">
          <h2>Repasses pendentes</h2>

          <div className="low-fi-table-wrapper">
            <table className="low-fi-table">
              <thead>
                <tr>
                  <th>Selecionar</th>
                  <th>Médico</th>
                  <th>Serviço</th>
                  <th>Data</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {/* Sem dados nesta etapa */}
              </tbody>
            </table>

            <div className="empty-state">
              Nenhum repasse selecionado.
            </div>
          </div>

          <div className="low-fi-actions">
            <button >
              Selecionar repasse
            </button>

            <button className="btn">
              Quitar repasse
            </button>
          </div>
        </section>
      </div>
    </Layout>
  );
}
