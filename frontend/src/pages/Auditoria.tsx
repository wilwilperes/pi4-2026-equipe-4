import { useMemo, useState, type FormEvent } from 'react';
import Layout from '../components/Layout';

type Resultado = 'SUCESSO' | 'FALHA';
type EventoTipo = 'LOGIN' | 'LOGOUT' | 'ACESSO_NEGADO';
type EventoFiltro = 'TODOS' | EventoTipo;
type ResultadoFiltro = 'TODOS' | Resultado;

interface RegistroAuditoria {
  id: number;
  usuario: string;
  email: string;
  dataHora: string;
  ip: string;
  evento: EventoTipo;
  detalhe?: string;
  resultado: Resultado;
}

interface Filtros {
  busca: string;
  dataInicial: string;
  dataFinal: string;
  evento: EventoFiltro;
  resultado: ResultadoFiltro;
}

const REGISTROS: RegistroAuditoria[] = [
  { id: 1, usuario: 'Mariana Costa', email: 'mariana@integrare.com', dataHora: '2026-10-20T09:42:18', ip: '192.168.1.12', evento: 'LOGIN', resultado: 'SUCESSO' },
  { id: 2, usuario: 'Rafael Almeida', email: 'rafael@integrare.com', dataHora: '2026-10-20T09:38:52', ip: '192.168.1.24', evento: 'LOGIN', resultado: 'SUCESSO' },
  { id: 3, usuario: 'Camila Oliveira', email: 'camila@integrare.com', dataHora: '2026-10-20T09:35:07', ip: '192.168.1.18', evento: 'LOGIN', detalhe: 'senha inválida', resultado: 'FALHA' },
  { id: 4, usuario: 'Camila Oliveira', email: 'camila@integrare.com', dataHora: '2026-10-20T09:34:41', ip: '192.168.1.18', evento: 'LOGIN', detalhe: 'senha inválida', resultado: 'FALHA' },
  { id: 5, usuario: 'Fernanda Lima', email: 'fernanda@integrare.com', dataHora: '2026-10-20T09:30:15', ip: '192.168.1.15', evento: 'LOGOUT', resultado: 'SUCESSO' },
  { id: 6, usuario: 'Lucas Santos', email: 'lucas@integrare.com', dataHora: '2026-10-20T09:26:33', ip: '192.168.1.21', evento: 'LOGIN', resultado: 'SUCESSO' },
  { id: 7, usuario: 'Paulo Rodrigues', email: 'paulo@integrare.com', dataHora: '2026-10-20T09:21:09', ip: '203.0.113.42', evento: 'LOGIN', detalhe: 'usuário inativo', resultado: 'FALHA' },
  { id: 8, usuario: 'Beatriz Souza', email: 'beatriz@integrare.com', dataHora: '2026-10-20T09:17:46', ip: '192.168.1.10', evento: 'LOGIN', resultado: 'SUCESSO' },
  { id: 9, usuario: 'Mariana Costa', email: 'mariana@integrare.com', dataHora: '2026-10-19T17:52:03', ip: '192.168.1.12', evento: 'LOGOUT', resultado: 'SUCESSO' },
  { id: 10, usuario: 'Rafael Almeida', email: 'rafael@integrare.com', dataHora: '2026-10-19T16:41:29', ip: '192.168.1.24', evento: 'LOGIN', resultado: 'SUCESSO' },
  { id: 11, usuario: 'Ana Martins', email: 'ana@integrare.com', dataHora: '2026-10-19T15:23:11', ip: '192.168.1.33', evento: 'LOGIN', detalhe: 'senha inválida', resultado: 'FALHA' },
  { id: 12, usuario: 'Lucas Santos', email: 'lucas@integrare.com', dataHora: '2026-10-19T14:08:56', ip: '192.168.1.21', evento: 'LOGOUT', resultado: 'SUCESSO' },
  { id: 13, usuario: 'Beatriz Souza', email: 'beatriz@integrare.com', dataHora: '2026-10-18T11:17:06', ip: '192.168.1.10', evento: 'LOGIN', resultado: 'SUCESSO' },
  { id: 14, usuario: 'Paulo Rodrigues', email: 'paulo@integrare.com', dataHora: '2026-10-18T10:04:37', ip: '203.0.113.42', evento: 'ACESSO_NEGADO', detalhe: 'usuário inativo', resultado: 'FALHA' },
  { id: 15, usuario: 'Fernanda Lima', email: 'fernanda@integrare.com', dataHora: '2026-10-17T18:35:22', ip: '192.168.1.15', evento: 'LOGOUT', resultado: 'SUCESSO' },
  { id: 16, usuario: 'Camila Oliveira', email: 'camila@integrare.com', dataHora: '2026-10-14T08:12:14', ip: '192.168.1.18', evento: 'LOGIN', resultado: 'SUCESSO' },
];

const FILTROS_INICIAIS: Filtros = {
  busca: '',
  dataInicial: '2026-10-14',
  dataFinal: '2026-10-20',
  evento: 'TODOS',
  resultado: 'TODOS',
};

const TAMANHOS_PAGINA = [8, 16, 32];

function formatarDataHora(valor: string): string {
  const [data, hora] = valor.split('T');
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano} · ${hora}`;
}

function rotuloEvento(registro: RegistroAuditoria): string {
  if (registro.evento === 'LOGOUT') return 'Logout';
  if (registro.evento === 'ACESSO_NEGADO') return `Acesso negado · ${registro.detalhe ?? ''}`;
  return registro.detalhe ? `Login · ${registro.detalhe}` : 'Login';
}

function formatarDataExtenso(data: string): string {
  if (!data) return '';
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

export default function Auditoria() {
  const [rascunho, setRascunho] = useState<Filtros>(FILTROS_INICIAIS);
  const [filtrosAplicados, setFiltrosAplicados] = useState<Filtros>(FILTROS_INICIAIS);
  const [pagina, setPagina] = useState(1);
  const [tamanhoPagina, setTamanhoPagina] = useState(8);

  const registrosFiltrados = useMemo(() => {
    const termo = filtrosAplicados.busca.trim().toLocaleLowerCase('pt-BR');
    return REGISTROS
      .filter((registro) => {
        const data = registro.dataHora.slice(0, 10);
        const buscaCorresponde =
          !termo ||
          `${registro.usuario} ${registro.email} ${registro.ip}`.toLocaleLowerCase('pt-BR').includes(termo);
        const inicioCorresponde = !filtrosAplicados.dataInicial || data >= filtrosAplicados.dataInicial;
        const fimCorresponde = !filtrosAplicados.dataFinal || data <= filtrosAplicados.dataFinal;
        const eventoCorresponde =
          filtrosAplicados.evento === 'TODOS' || registro.evento === filtrosAplicados.evento;
        const resultadoCorresponde =
          filtrosAplicados.resultado === 'TODOS' || registro.resultado === filtrosAplicados.resultado;
        return buscaCorresponde && inicioCorresponde && fimCorresponde && eventoCorresponde && resultadoCorresponde;
      })
      .sort((a, b) => b.dataHora.localeCompare(a.dataHora));
  }, [filtrosAplicados]);

  const totalPaginas = Math.max(1, Math.ceil(registrosFiltrados.length / tamanhoPagina));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const registrosPagina = registrosFiltrados.slice(
    (paginaAtual - 1) * tamanhoPagina,
    paginaAtual * tamanhoPagina,
  );
  const primeiroRegistro = registrosFiltrados.length === 0 ? 0 : (paginaAtual - 1) * tamanhoPagina + 1;
  const ultimoRegistro = Math.min(paginaAtual * tamanhoPagina, registrosFiltrados.length);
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
    const limpos: Filtros = { busca: '', dataInicial: '', dataFinal: '', evento: 'TODOS', resultado: 'TODOS' };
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
                <span>Usuário ou endereço IP</span>
                <input
                  type="search"
                  value={rascunho.busca}
                  onChange={(event) => atualizarRascunho('busca', event.target.value)}
                  placeholder="Nome, e-mail ou IP"
                />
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
                  onChange={(event) => atualizarRascunho('evento', event.target.value as EventoFiltro)}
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
                  onChange={(event) => atualizarRascunho('resultado', event.target.value as ResultadoFiltro)}
                >
                  <option value="TODOS">Todos os resultados</option>
                  <option value="SUCESSO">Sucesso</option>
                  <option value="FALHA">Falha</option>
                </select>
              </label>
            </div>
            <div className="audit-filter-footer">
              <p>Consulte por usuário, período, origem ou resultado do acesso.</p>
              <div className="audit-filter-actions">
                <button type="button" className="audit-clear-button" onClick={limparFiltros}>
                  Limpar filtros
                </button>
                <button type="submit" className="audit-apply-button" disabled={!intervaloValido}>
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
              <span className="audit-record-count">{registrosFiltrados.length} registros de demonstração</span>
            </div>
            <p>
              {filtrosAplicados.dataInicial || filtrosAplicados.dataFinal
                ? `${filtrosAplicados.dataInicial ? formatarDataExtenso(filtrosAplicados.dataInicial) : 'Início'} a ${filtrosAplicados.dataFinal ? formatarDataExtenso(filtrosAplicados.dataFinal) : 'hoje'}`
                : 'Todo o período'}{' '}
              · Mais recentes primeiro
            </p>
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
                {registrosPagina.map((registro) => (
                  <tr key={registro.id}>
                    <td>
                      <span className="audit-user-name">{registro.usuario}</span>
                      <span className="audit-user-email">{registro.email}</span>
                    </td>
                    <td>{formatarDataHora(registro.dataHora)}</td>
                    <td>{registro.ip}</td>
                    <td>{rotuloEvento(registro)}</td>
                    <td>
                      <span className={`audit-result ${registro.resultado.toLowerCase()}`}>
                        {registro.resultado === 'SUCESSO' ? 'Sucesso' : 'Falha'}
                      </span>
                    </td>
                  </tr>
                ))}
                {registrosPagina.length === 0 && (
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
                Exibindo {primeiroRegistro}–{ultimoRegistro} de {registrosFiltrados.length} registros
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
              <button type="button" onClick={() => setPagina((atual) => Math.max(1, atual - 1))} disabled={paginaAtual <= 1}>
                Anterior
              </button>
              {Array.from({ length: totalPaginas }, (_, index) => index + 1).map((numero) => (
                <button
                  type="button"
                  key={numero}
                  className={numero === paginaAtual ? 'active' : ''}
                  aria-current={numero === paginaAtual ? 'page' : undefined}
                  aria-label={`Página ${numero}`}
                  onClick={() => setPagina(numero)}
                >
                  {numero}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPagina((atual) => Math.min(totalPaginas, atual + 1))}
                disabled={paginaAtual >= totalPaginas}
              >
                Próxima
              </button>
            </nav>
          </footer>
          <p className="audit-disclaimer">
            Registros somente para consulta. Horários apresentados no fuso de Brasília (UTC−3).
          </p>
        </section>

        <p className="audit-demo-notice" role="note">
          Esta tela usa registros fictícios de demonstração. A API atual não disponibiliza consulta do histórico de auditoria.
        </p>
      </div>
    </Layout>
  );
}
