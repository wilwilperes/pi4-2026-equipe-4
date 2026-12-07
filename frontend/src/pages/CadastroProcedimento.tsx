import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Layout from '../components/Layout';
import { ApiError, api } from '../services/api';
import { listarProcedimentos } from '../services/procedimentos';
import type { DadosProcedimento, Procedimento } from '../types';

export default function CadastroProcedimento() {
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState('');
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [valorBase, setValorBase] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;

    listarProcedimentos()
      .then((resultado) => {
        if (!ativo) return;
        setProcedimentos(resultado);
      })
      .catch((error: unknown) => {
        if (!ativo) return;
        setErro(error instanceof ApiError ? error.message : 'Não foi possível carregar os procedimentos.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const procedimentosFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase('pt-BR');
    return procedimentos.filter(
      (procedimento) =>
        procedimento.nome.toLocaleLowerCase('pt-BR').includes(termo) ||
        procedimento.descricao.toLocaleLowerCase('pt-BR').includes(termo),
    );
  }, [busca, procedimentos]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);

    const payload: DadosProcedimento = {
      nome: nome.trim(),
      descricao: descricao.trim(),
      valorBase: Math.round(Number(valorBase) * 100) / 100,
    };

    setEnviando(true);
    try {
      const procedimento = await api.post<Procedimento>('/procedures/create-procedure', payload);
      setProcedimentos((anteriores) => [procedimento, ...anteriores]);
      setNome('');
      setDescricao('');
      setValorBase('');
      setFormularioAberto(false);
    } catch (error) {
      setErro(error instanceof ApiError ? error.message : 'Não foi possível cadastrar o procedimento.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Layout
      title={formularioAberto ? 'Cadastro de procedimento' : 'Procedimentos da clínica'}
      subtitle={
        formularioAberto
          ? 'Informe os dados do novo procedimento para incluí-lo na clínica'
          : 'Gerencie os serviços oferecidos pela clínica e edite suas configurações'
      }
    >
      {formularioAberto ? (
        <section className="create-user-page create-procedure-page" aria-labelledby="create-procedure-title">
          <div className="create-user-heading">
            <div>
              <h2 id="create-procedure-title">Cadastro de procedimento</h2>
              <p>Informe os dados do novo procedimento para incluí-lo na clínica.</p>
            </div>
            <button
              type="button"
              className="create-user-back"
              onClick={() => {
                setErro(null);
                setFormularioAberto(false);
              }}
              aria-label="Voltar à lista de procedimentos"
              title="Voltar à lista de procedimentos"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
          </div>

          <form className="create-user-card" onSubmit={handleSubmit}>
            {erro && <div className="login-error" role="alert">{erro}</div>}

            <div className="field">
              <label htmlFor="procedimento-nome">Nome do procedimento</label>
              <input
                id="procedimento-nome"
                type="text"
                placeholder="Ex.: Consulta odontológica inicial"
                required
                value={nome}
                onChange={(event) => setNome(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="procedimento-descricao">Descrição</label>
              <input
                id="procedimento-descricao"
                type="text"
                placeholder="Ex.: Avaliação clínica, anamnese e orientação inicial."
                required
                value={descricao}
                onChange={(event) => setDescricao(event.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="procedimento-valor">Valor base (R$) — número positivo, até 2 casas decimais</label>
              <input
                id="procedimento-valor"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0,00"
                required
                value={valorBase}
                onChange={(event) => setValorBase(event.target.value)}
              />
            </div>

            <button type="submit" className="create-user-submit" disabled={enviando}>
              {enviando ? 'Cadastrando…' : 'Cadastrar procedimento'}
            </button>
          </form>
        </section>
      ) : (
        <section className="users-page procedures-page" aria-labelledby="procedures-title">
          <div className="users-toolbar">
            <h2 id="procedures-title">Procedimentos</h2>
            <button
              type="button"
              className="users-add-button"
              onClick={() => {
                setErro(null);
                setFormularioAberto(true);
              }}
            >
              <span aria-hidden="true">+</span> Cadastrar procedimento
            </button>
          </div>

          <label className="users-search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              type="search"
              aria-label="Buscar procedimento"
              placeholder="Buscar procedimento..."
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
            />
          </label>

          {erro && <div className="login-error" role="alert">{erro}</div>}
          {carregando ? (
            <div className="users-empty"><p>Carregando procedimentos…</p></div>
          ) : procedimentosFiltrados.length === 0 ? (
            <div className="users-empty">
              <div className="users-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M5 20v-1.5a7 7 0 0 1 14 0V20" />
                </svg>
              </div>
              <h3>{busca ? 'Nenhum procedimento encontrado' : 'Nenhum procedimento cadastrado'}</h3>
              <p>
                {busca
                  ? 'Tente alterar os termos da busca.'
                  : 'Cadastre o primeiro procedimento para começar a gerenciar os serviços da clínica.'}
              </p>
              {!busca && (
                <button
                  type="button"
                  className="users-add-button"
                  onClick={() => setFormularioAberto(true)}
                >
                  <span aria-hidden="true">+</span> Cadastrar procedimento
                </button>
              )}
            </div>
          ) : (
            <div className="procedure-list">
              {procedimentosFiltrados.map((procedimento) => (
                <article className="users-list-row procedure-list-row" key={procedimento.id}>
                  <div className="users-list-details">
                    <strong>{procedimento.nome}</strong>
                  </div>
                  <div className="procedure-actions">
                    <button
                      type="button"
                      className="procedure-action"
                      aria-label={`Editar ${procedimento.nome} (indisponível)`}
                      title="Edição ainda não disponível no back-end"
                      disabled
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="m14 5 5 5M4 20l4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className="procedure-action"
                      aria-label={`Excluir ${procedimento.nome} (indisponível)`}
                      title="Exclusão ainda não disponível no back-end"
                      disabled
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
                      </svg>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </Layout>
  );
}
