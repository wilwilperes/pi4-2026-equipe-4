import { useEffect, useState, type FormEvent } from 'react';
import { LinhaErro, LinhasCarregando } from '../components/EstadosTela';
import Layout from '../components/Layout';
import {
  listarLogsAuditoria,
  type EventoAuditoriaFiltro,
  type RegistroAuditoria,
  type ResultadoAuditoriaFiltro,
} from '../services/auditoria';
import { mensagemErro } from '../services/comum';
import { listarUsuarios } from '../services/usuarios';
import type { Usuario } from '../types';

interface Filtros {
  usuarioId: string;
  dataInicial: string;
  dataFinal: string;
  evento: EventoAuditoriaFiltro;
  resultado: ResultadoAuditoriaFiltro;
}

const FILTROS_INICIAIS: Filtros = {
  usuarioId: 'TODOS',
  dataInicial: '',
  dataFinal: '',
  evento: 'TODOS',
  resultado: 'TODOS',
};

const TAMANHOS_PAGINA = [8, 16, 32];

const ROTULOS_EVENTOS: Record<string, string> = {
  LOGIN: 'Login',
  LOGOUT: 'Logout',
  ACESSO_NEGADO: 'Acesso negado',
  LGPD_EXPORTACAO: 'LGPD · Exportação',
  LGPD_CORRECAO: 'LGPD · Correção',
  LGPD_ELIMINACAO: 'LGPD · Eliminação',
  LGPD_ANONIMIZACAO: 'LGPD · Anonimização',
  LGPD_INDEFERIMENTO: 'LGPD · Indeferimento',
  ENVIO_RELATORIO: 'Envio de relatório',
  PENDENCIA_SEM_EMAIL: 'Pendência de e-mail',
};

const FORMATADOR_DATA_HORA_BRASILIA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function formatarDataHora(valor: string): string {
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return valor;

  const partes = Object.fromEntries(
    FORMATADOR_DATA_HORA_BRASILIA.formatToParts(data).map((parte) => [parte.type, parte.value]),
  );
  return `${partes.day}/${partes.month}/${partes.year} · ${partes.hour}:${partes.minute}:${partes.second}`;
}

function rotuloEvento(registro: RegistroAuditoria): string {
  const base = ROTULOS_EVENTOS[registro.evento] ?? registro.evento;
  return registro.detalhe ? `${base} · ${registro.detalhe}` : base;
}

function gerarPaginasVisiveis(paginaAtual: number, totalPaginas: number): number[] {
  const maxBotoes = 7;
  if (totalPaginas <= maxBotoes) {
    return Array.from({ length: totalPaginas }, (_, index) => index + 1);
  }
  const metade = Math.floor(maxBotoes / 2);
  let inicio = Math.max(1, paginaAtual - metade);
  const fim = Math.min(totalPaginas, inicio + maxBotoes - 1);
  inicio = Math.max(1, fim - maxBotoes + 1);
  return Array.from({ length: fim - inicio + 1 }, (_, index) => inicio + index);
}

export default function Auditoria() {
  const [rascunho, setRascunho] = useState<Filtros>(FILTROS_INICIAIS);
  const [filtrosAplicados, setFiltrosAplicados] = useState<Filtros>(FILTROS_INICIAIS);
  const [pagina, setPagina] = useState(1);
  const [tamanhoPagina, setTamanhoPagina] = useState(8);

  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [registros, setRegistros] = useState<RegistroAuditoria[]>([]);
  const [totalRegistros, setTotalRegistros] = useState(0);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function carregarUsuarios() {
      try {
        const lista = await listarUsuarios();
        if (ativo) setUsuarios(lista);
      } catch {
        if (ativo) setUsuarios([]);
      }
    }

    void carregarUsuarios();
    return () => {
      ativo = false;
    };
  }, []);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro(null);
      try {
        const resposta = await listarLogsAuditoria({
          ...filtrosAplicados,
          pagina,
          tamanhoPagina,
        });
        if (!ativo) return;
        setRegistros(resposta.registros);
        setTotalRegistros(resposta.total);
        setTotalPaginas(Math.max(1, resposta.totalPaginas));
      } catch (e) {
        if (!ativo) return;
        setRegistros([]);
        setTotalRegistros(0);
        setTotalPaginas(1);
        setErro(mensagemErro(e, 'carregar o histórico de auditoria'));
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();
    return () => {
      ativo = false;
    };
  }, [filtrosAplicados, pagina, tamanhoPagina, tentativa]);

  const paginaAtual = Math.min(pagina, totalPaginas);
  const paginasVisiveis = gerarPaginasVisiveis(paginaAtual, totalPaginas);
  const primeiroRegistro = totalRegistros === 0 ? 0 : (paginaAtual - 1) * tamanhoPagina + 1;
  const ultimoRegistro = Math.min(paginaAtual * tamanhoPagina, totalRegistros);
  const intervaloValido =
    !rascunho.dataInicial || !rascunho.dataFinal || rascunho.dataInicial <= rascunho.dataFinal;

  function atualizarRascunho<K extends keyof Filtros>(campo: K, valor: Filtros[K]) {
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
  }

  function aplicarFiltros(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!intervaloValido) return;
    setFiltrosAplicados({ ...rascunho });
    setPagina(1);
  }

  function limparFiltros() {
    const limpos: Filtros = {
      usuarioId: 'TODOS',
      dataInicial: '',
      dataFinal: '',
      evento: 'TODOS',
      resultado: 'TODOS',
    };
    setRascunho(limpos);
    setFiltrosAplicados(limpos);
    setPagina(1);
  }

  return (
    <Layout title="Auditoria" subtitle="Consulte o histórico de acesso ao sistema e acompanhe a segurança da clínica">
      <div className="audit-page">
        <section className="audit-card audit-filter-card" aria-labelledby="audit-filters-title">
          <h2 id="audit-filters-title">Filtrar acessos</h2>
          <form onSubmit={aplicarFiltros}>
            <div className="audit-filter-grid">
              <label className="audit-field audit-search-field">
                <span>Usuário</span>
                <select
                  value={rascunho.usuarioId}
                  onChange={(event) => atualizarRascunho('usuarioId', event.target.value)}
                >
                  <option value="TODOS">Todos os usuários</option>
                  {usuarios.map((usuario) => (
                    <option key={usuario.id} value={usuario.id}>
                      {usuario.nome} ({usuario.email})
                    </option>
                  ))}
                </select>
              </label>
              <label className="audit-field">
                <span>Data inicial</span>
                <input
                  type="date"
                  value={rascunho.dataInicial}
                  max={rascunho.dataFinal || undefined}
                  aria-invalid={!intervaloValido}
                  onChange={(event) => atualizarRascunho('dataInicial', event.target.value)}
                />
              </label>
              <label className="audit-field">
                <span>Data final</span>
                <input
                  type="date"
                  value={rascunho.dataFinal}
                  min={rascunho.dataInicial || undefined}
                  aria-invalid={!intervaloValido}
                  onChange={(event) => atualizarRascunho('dataFinal', event.target.value)}
                />
              </label>
              <label className="audit-field">
                <span>Evento</span>
                <select
                  value={rascunho.evento}
                  onChange={(event) =>
                    atualizarRascunho('evento', event.target.value as EventoAuditoriaFiltro)
                  }
                >
                  <option value="TODOS">Todos os eventos</option>
                  <option value="LOGIN">Login</option>
                  <option value="LOGOUT">Logout</option>
                  <option value="ACESSO_NEGADO">Acesso negado</option>
                </select>
              </label>
              <label className="audit-field">
                <span>Resultado</span>
                <select
                  value={rascunho.resultado}
                  onChange={(event) =>
                    atualizarRascunho('resultado', event.target.value as ResultadoAuditoriaFiltro)
                  }
                >
                  <option value="TODOS">Todos os resultados</option>
                  <option value="SUCESSO">Sucesso</option>
                  <option value="FALHA">Falha</option>
                </select>
              </label>
            </div>
            <div className="audit-filter-footer">
              <div className="audit-filter-actions">
                <button type="button" className="audit-clear-button" onClick={limparFiltros}>
                  Limpar filtros
                </button>
                <button type="submit" className="audit-apply-button" disabled={!intervaloValido || carregando}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="10.8" cy="10.8" r="6.3" />
                    <path d="m16 16 4.5 4.5" />
                  </svg>
                  Aplicar filtros
                </button>
              </div>
            </div>
            {!intervaloValido && (
              <p className="audit-validation-error" role="alert">
                A data inicial deve ser anterior ou igual à data final.
              </p>
            )}
          </form>
        </section>

        <section className="audit-card audit-history-card" aria-labelledby="audit-history-title">
          <header className="audit-history-header">
            <div className="audit-heading-line">
              <h2 id="audit-history-title">Histórico de acessos</h2>
              <span className="audit-record-count">
                {totalRegistros} {totalRegistros === 1 ? 'registro' : 'registros'}
              </span>
            </div>
          </header>

          <div className="audit-table-scroll">
            <table className="audit-table">
              <thead>
                <tr>
                  <th scope="col">Usuário</th>
                  <th scope="col" aria-sort="descending">Data e hora ↓</th>
                  <th scope="col">Endereço IP</th>
                  <th scope="col">Evento</th>
                  <th scope="col">Resultado</th>
                </tr>
              </thead>
              <tbody>
                {carregando ? (
                  <LinhasCarregando colunas={5} linhas={tamanhoPagina} />
                ) : erro ? (
                  <LinhaErro
                    colunas={5}
                    titulo="Erro ao carregar histórico de auditoria"
                    mensagem={erro}
                    onTentarNovamente={() => setTentativa((valor) => valor + 1)}
                  />
                ) : registros.length > 0 ? (
                  registros.map((registro) => (
                    <tr key={registro.id}>
                      <td>
                        <span className="audit-user-name">{registro.usuario}</span>
                        <span className="audit-user-email">{registro.email}</span>
                      </td>
                      <td className="audit-col-nowrap">{formatarDataHora(registro.dataHora)}</td>
                      <td className="audit-col-nowrap">{registro.ip}</td>
                      <td>{rotuloEvento(registro)}</td>
                      <td className="audit-col-nowrap">
                        <span className={`audit-result ${registro.resultado.toLowerCase()}`}>
                          {registro.resultado === 'SUCESSO' ? 'Sucesso' : 'Falha'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="audit-empty">
                      Nenhum acesso encontrado com os filtros selecionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <footer className="audit-table-footer">
            <div className="audit-page-size">
              <span>
                Exibindo {primeiroRegistro}–{ultimoRegistro} de {totalRegistros} registros
              </span>
              <label>
                <span className="sr-only">Registros por página</span>
                <select
                  value={tamanhoPagina}
                  onChange={(event) => {
                    setTamanhoPagina(Number(event.target.value));
                    setPagina(1);
                  }}
                >
                  {TAMANHOS_PAGINA.map((tamanho) => (
                    <option key={tamanho} value={tamanho}>{tamanho} por página</option>
                  ))}
                </select>
              </label>
            </div>
            <nav className="audit-pagination" aria-label="Paginação do histórico de acessos">
              <button
                type="button"
                onClick={() => setPagina((atual) => Math.max(1, atual - 1))}
                disabled={carregando || paginaAtual <= 1}
              >
                Anterior
              </button>
              {paginasVisiveis.map((numero) => (
                <button
                  type="button"
                  key={numero}
                  className={numero === paginaAtual ? 'active' : ''}
                  aria-current={numero === paginaAtual ? 'page' : undefined}
                  aria-label={`Página ${numero}`}
                  disabled={carregando}
                  onClick={() => setPagina(numero)}
                >
                  {numero}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPagina((atual) => Math.min(totalPaginas, atual + 1))}
                disabled={carregando || paginaAtual >= totalPaginas}
              >
                Próxima
              </button>
            </nav>
          </footer>
        </section>
      </div>
    </Layout>
  );
}
