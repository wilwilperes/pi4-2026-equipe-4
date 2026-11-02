import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { api } from '../services/api';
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

export default function RepassesPendentes() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);

  const [profissionalId, setProfissionalId] = useState('');
  const [procedimentoId, setProcedimentoId] = useState('');
  const [dataInicio, setDataInicio] = useState(primeiroDiaMes);
  const [dataFim, setDataFim] = useState(hojeIso());

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    async function carregarFiltros() {
      const [resultadoProfissionais, resultadoProcedimentos] =
        await Promise.allSettled([
          api.get<Profissional[]>('/professionals/getall-professionals'),
          listarProcedimentos(),
        ]);

      if (resultadoProfissionais.status === 'fulfilled') {
        setProfissionais(resultadoProfissionais.value.filter((p) => p.ativo));
      }

      if (resultadoProcedimentos.status === 'fulfilled') {
        setProcedimentos(resultadoProcedimentos.value.filter((p) => p.ativo));
      }

      if (
        resultadoProfissionais.status === 'rejected' ||
        resultadoProcedimentos.status === 'rejected'
      ) {
        setErro('Não foi possível carregar todos os filtros.');
      }

      setCarregando(false);
    }

    void carregarFiltros();
  }, []);

  function limparFiltros() {
    setProfissionalId('');
    setProcedimentoId('');
    setDataInicio('');
    setDataFim('');
    setErro(null);
  }

  function aplicarFiltros() {
    setErro(
      'A API ainda não disponibiliza a consulta dos atendimentos e repasses.',
    );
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
              onChange={(e) => setProfissionalId(e.target.value)}
            >
              <option value="">Todos os dentistas</option>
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
              onChange={(e) => setProcedimentoId(e.target.value)}
            >
              <option value="">Todos os procedimentos</option>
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

        {carregando && <p>Carregando filtros...</p>}
      </div>

      {erro && (
        <div
          className="login-error"
          role="alert"
          style={{ marginTop: 14 }}
        >
          {erro}
        </div>
      )}

      <div className="report-table-wrap" style={{ marginTop: 16 }}>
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
            <tr>
              <td colSpan={11} className="report-empty">
                A consulta de repasses depende de uma rota disponível na API.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
