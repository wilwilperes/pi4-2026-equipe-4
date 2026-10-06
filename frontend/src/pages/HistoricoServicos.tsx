import Layout from '../components/Layout';

export default function HistoricoServicos() {
  return (
    <Layout>
      <div className="page">
        <div className="page-header">
          <div>
            <h1>Histórico de Serviços</h1>
            <p>Consulta dos serviços realizados na clínica.</p>
          </div>
        </div>

        <section className="low-fi-card">
          <h2>Filtros de consulta</h2>

          <div className="low-fi-form-grid">
            <label>
              Data inicial
              <input type="date" />
            </label>

            <label>
              Data final
              <input type="date" />
            </label>

            <label>
              Médico
              <select>
                <option value="">Selecionar médico</option>
              </select>
            </label>

            <label>
              Procedimento
              <select>
                <option value="">Selecionar procedimento</option>
              </select>
            </label>

            <label>
              Status
              <select>
                <option value="">Selecionar status</option>
              </select>
            </label>
          </div>

          <div className="low-fi-actions">
            <button className="btn">
              Filtrar
            </button>
          </div>
        </section>

        <section className="low-fi-card">
          <h2>Serviços encontrados</h2>

          <div className="low-fi-table-wrapper">
            <table className="low-fi-table">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Médico</th>
                  <th>Procedimento</th>
                  <th>Status</th>
                  <th>Valor</th>
                </tr>
              </thead>

              <tbody>
                {/* Sem dados nesta etapa */}
              </tbody>
            </table>

            <div className="empty-state">
              Nenhum serviço encontrado.
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}
