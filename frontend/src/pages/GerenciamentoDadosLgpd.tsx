import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';
import { AlertaErro } from '../components/EstadosTela';
import { SearchIcon } from '../components/icons';
import Layout from '../components/Layout';
import { useToast } from '../context/ToastContext';
import { formatarCpf, listarPacientes, somenteDigitos } from '../services/pacientes';
import { listarDentistas } from '../services/dentistas';
import {
  buscarTitularLgpd,
  criarSolicitacaoLgpd,
  type SolicitacaoLgpd,
  type TipoSolicitacaoLgpd,
  type TipoTitularLgpd,
  type TitularLgpd,
} from '../services/lgpd';
import { mensagemErro } from '../services/comum';
import type { Paciente, Profissional } from '../types';

type CategoriaTitular = Extract<TipoTitularLgpd, 'PACIENTE' | 'PROFISSIONAL'>;

interface ResultadoBusca {
  id: string;
  nome: string;
  identificador: string;
}

const ACOES_LGPD: { tipo: TipoSolicitacaoLgpd; titulo: string; descricao: string; botao: string }[] = [
  {
    tipo: 'ANONIMIZACAO',
    titulo: 'Anonimizar Dados',
    descricao: 'Preserva o histórico sem identificar o titular.',
    botao: 'Anonimizar Dados',
  },
  {
    tipo: 'ELIMINACAO',
    titulo: 'Eliminar Dados',
    descricao: 'Exclui os dados, respeitando as obrigações legais.',
    botao: 'Eliminar Dados',
  },
];

const TITULOS_ACAO: Record<TipoSolicitacaoLgpd, string> = {
  EXPORTACAO: 'exportação de dados',
  CORRECAO: 'correção de dados',
  ELIMINACAO: 'eliminação de dados',
  ANONIMIZACAO: 'anonimização de dados',
};

function normalizarTexto(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
}

function correspondeBusca(busca: string, nome: string, cpfOuEmail: string): boolean {
  const termo = normalizarTexto(busca.trim());
  const cpfTermo = somenteDigitos(busca);
  return normalizarTexto(`${nome} ${cpfOuEmail}`).includes(termo) ||
    (cpfTermo.length > 0 && somenteDigitos(cpfOuEmail).includes(cpfTermo));
}

function resultadosPacientes(busca: string, pacientes: Paciente[]): ResultadoBusca[] {
  return pacientes
    .filter((paciente) => correspondeBusca(busca, paciente.nome, paciente.cpf))
    .map((paciente) => ({
      id: paciente.id,
      nome: paciente.nome,
      identificador: formatarCpf(paciente.cpf),
    }));
}

function resultadosProfissionais(busca: string, profissionais: Profissional[]): ResultadoBusca[] {
  return profissionais
    .filter((profissional) =>
      correspondeBusca(busca, profissional.nome, `${profissional.email ?? ''} ${profissional.cro}`),
    )
    .map((profissional) => ({
      id: profissional.id,
      nome: profissional.nome,
      identificador: profissional.email || `CRO ${profissional.cro}`,
    }));
}

export default function GerenciamentoDadosLgpd() {
  const toast = useToast();
  const [categoria, setCategoria] = useState<CategoriaTitular>('PACIENTE');
  const [busca, setBusca] = useState('');
  const [resultados, setResultados] = useState<ResultadoBusca[]>([]);
  const [buscaRealizada, setBuscaRealizada] = useState(false);
  const [carregandoBusca, setCarregandoBusca] = useState(false);
  const [erroBusca, setErroBusca] = useState<string | null>(null);
  const [titular, setTitular] = useState<TitularLgpd | null>(null);
  const [titularSelecionadoId, setTitularSelecionadoId] = useState<string | null>(null);
  const [carregandoTitular, setCarregandoTitular] = useState(false);
  const [erroTitular, setErroTitular] = useState<string | null>(null);
  const [acaoSolicitada, setAcaoSolicitada] = useState<TipoSolicitacaoLgpd | null>(null);
  const [processando, setProcessando] = useState(false);
  const [solicitacaoCriada, setSolicitacaoCriada] = useState<SolicitacaoLgpd | null>(null);

  function trocarCategoria(novaCategoria: CategoriaTitular) {
    setCategoria(novaCategoria);
    setResultados([]);
    setBuscaRealizada(false);
    setTitular(null);
    setTitularSelecionadoId(null);
    setErroBusca(null);
    setErroTitular(null);
    setSolicitacaoCriada(null);
  }

  async function executarBusca() {
    if (!busca.trim()) {
      setErroBusca('Informe o nome, CPF ou e-mail para localizar o titular.');
      return;
    }

    setCarregandoBusca(true);
    setErroBusca(null);
    setErroTitular(null);
    setTitular(null);
    setTitularSelecionadoId(null);
    setResultados([]);
    setBuscaRealizada(false);
    setSolicitacaoCriada(null);
    try {
      const encontrados = categoria === 'PACIENTE'
        ? resultadosPacientes(busca, await listarPacientes())
        : resultadosProfissionais(busca, await listarDentistas());
      setResultados(encontrados);
      setBuscaRealizada(true);
      if (encontrados.length === 1) {
        await selecionarTitular(encontrados[0].id);
      }
    } catch (e) {
      setResultados([]);
      setBuscaRealizada(false);
      setErroBusca(mensagemErro(e, 'buscar titulares'));
    } finally {
      setCarregandoBusca(false);
    }
  }

  function buscar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void executarBusca();
  }

  async function selecionarTitular(id: string) {
    const tipoTitular: TipoTitularLgpd = categoria;
    setTitularSelecionadoId(id);
    setTitular(null);
    setErroTitular(null);
    setCarregandoTitular(true);
    setSolicitacaoCriada(null);
    try {
      setTitular(await buscarTitularLgpd(tipoTitular, id));
    } catch (e) {
      setErroTitular(mensagemErro(e, 'consultar os dados LGPD do titular'));
    } finally {
      setCarregandoTitular(false);
    }
  }

  async function confirmarSolicitacao() {
    if (!titular || !acaoSolicitada) return;
    setProcessando(true);
    try {
      const criada = await criarSolicitacaoLgpd({
        titularId: titular.id,
        tipoTitular: categoria,
        tipo: acaoSolicitada,
      });
      setSolicitacaoCriada(criada);
      setAcaoSolicitada(null);
      toast.sucesso('Solicitação LGPD registrada como pendente.');
    } catch (e) {
      toast.erro(mensagemErro(e, 'registrar a solicitação LGPD'));
    } finally {
      setProcessando(false);
    }
  }

  const tituloTipo = categoria === 'PACIENTE' ? 'paciente' : 'dentista';

  return (
    <Layout
      title="Gerenciamento de Dados LGPD"
      subtitle="Consulte, edite ou exporte dados mediante solicitação do titular"
    >
      <div className="lgpd-gerenciamento">
        <section className="lgpd-localizar-card" aria-labelledby="lgpd-localizar-titulo">
          <h2 id="lgpd-localizar-titulo">Localizar titular</h2>
          <div className="lgpd-tabs" role="tablist" aria-label="Categoria do titular">
            <button
              type="button"
              role="tab"
              aria-selected={categoria === 'PACIENTE'}
              className={categoria === 'PACIENTE' ? 'active' : ''}
              onClick={() => trocarCategoria('PACIENTE')}
            >
              Pacientes
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={categoria === 'PROFISSIONAL'}
              className={categoria === 'PROFISSIONAL' ? 'active' : ''}
              onClick={() => trocarCategoria('PROFISSIONAL')}
            >
              Dentistas
            </button>
          </div>

          <form className="lgpd-busca-form" onSubmit={(event) => void buscar(event)}>
            <label className="sr-only" htmlFor="lgpd-busca-titular">
              Nome, CPF ou e-mail
            </label>
            <input
              id="lgpd-busca-titular"
              type="search"
              value={busca}
              onChange={(event) => setBusca(event.target.value)}
              placeholder={categoria === 'PACIENTE'
                ? 'Buscar por Nome ou CPF do titular'
                : 'Buscar por Nome, CRO ou E-mail do titular'}
            />
            <button type="submit" className="lgpd-buscar-btn" disabled={carregandoBusca}>
              <SearchIcon />
              {carregandoBusca ? 'Buscando…' : 'Buscar titular'}
            </button>
          </form>
        </section>

        {erroBusca && <AlertaErro mensagem={erroBusca} onTentarNovamente={() => void executarBusca()} />}

        {buscaRealizada && !erroBusca && (
          resultados.length > 1 || resultados.length === 0 || (erroTitular && !titular)
        ) && (
          <section className="lgpd-resultados" aria-labelledby="lgpd-resultados-titulo">
            {resultados.length > 1 && (
              <>
                <h2 id="lgpd-resultados-titulo">
                  Titulares encontrados <span>({resultados.length})</span>
                </h2>
                <div className="lgpd-resultados-lista">
                  {resultados.map((resultado) => (
                    <button
                      type="button"
                      key={resultado.id}
                      className="lgpd-resultado-item"
                      onClick={() => void selecionarTitular(resultado.id)}
                      disabled={carregandoTitular}
                      aria-pressed={titular?.id === resultado.id}
                    >
                      <span>
                        <strong>{resultado.nome}</strong>
                        <small>{resultado.identificador}</small>
                      </span>
                      <span className="lgpd-resultado-abrir">Consultar</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {resultados.length === 0 && (
              <>
                <h2 id="lgpd-resultados-titulo">Titulares encontrados <span>(0)</span></h2>
                <div className="lgpd-busca-vazia" role="status">
                  <SearchIcon />
                  <strong>Nenhum titular encontrado</strong>
                  <span>Não encontramos {tituloTipo} com os dados informados.</span>
                </div>
              </>
            )}
          </section>
        )}

        {carregandoTitular && (
          <div className="lgpd-carregando-titular" role="status" aria-busy="true">
            Carregando dados do titular…
          </div>
        )}
        {erroTitular && <AlertaErro mensagem={erroTitular} onTentarNovamente={() => {
          if (titularSelecionadoId) void selecionarTitular(titularSelecionadoId);
        }} />}

        {titular && (
          <>
            <section className="lgpd-titular-selecionado" aria-labelledby="lgpd-titular-nome">
              <div className="lgpd-titular-card-head">
                <div>
                  <p className="lgpd-kicker">Titular selecionado</p>
                  <h2 id="lgpd-titular-nome">{titular.nome}</h2>
                </div>
                <span className={`lgpd-tipo-pill${titular.anonimizado ? ' anonimizado' : ''}`}>
                  {titular.anonimizado ? 'Anonimizado' : 'Dados localizados'}
                </span>
              </div>
              <dl className="lgpd-titular-info">
                <div><dt>{categoria === 'PACIENTE' ? 'CPF' : 'E-mail'}</dt><dd>{titular.cpf ? formatarCpf(titular.cpf) : titular.email ?? '—'}</dd></div>
                <div><dt>Papel</dt><dd>{categoria === 'PACIENTE' ? 'Paciente' : 'Dentista'}</dd></div>
                <div><dt>Atendimentos vinculados</dt><dd>{titular.servicosCount}</dd></div>
              </dl>
            </section>

            <section className="lgpd-acoes-section" aria-labelledby="lgpd-acoes-titulo">
              <h2 id="lgpd-acoes-titulo">Ações LGPD</h2>
              {solicitacaoCriada && (
                <div className="lgpd-solicitacao-sucesso" role="status">
                  Solicitação de {TITULOS_ACAO[solicitacaoCriada.tipo]} criada. Status: Pendente.
                  <Link to="/solicitacoes-lgpd">Consultar solicitações</Link>
                </div>
              )}

              <div className="lgpd-acoes-grid">
                {ACOES_LGPD.map((acao) => (
                  <article key={acao.tipo} className={`lgpd-acao-card ${acao.tipo.toLowerCase()}`}>
                    <p>{acao.descricao}</p>
                    <button type="button" onClick={() => setAcaoSolicitada(acao.tipo)}>
                      {acao.botao}
                    </button>
                  </article>
                ))}
              </div>
              <p className="lgpd-acoes-nota">
                As ações serão registradas como solicitações pendentes e precisam ser analisadas antes da execução.
              </p>
            </section>
          </>
        )}

        <p className="lgpd-aviso">
          Realize as ações mediante solicitação do titular e validação de identidade. As operações devem ser registradas para auditoria.
        </p>

        <ConfirmDialog
          aberto={acaoSolicitada !== null}
          titulo="Registrar solicitação LGPD?"
          confirmarLabel="Registrar solicitação"
          processando={processando}
          processandoLabel="Registrando…"
          tipo="aviso"
          onConfirmar={() => void confirmarSolicitacao()}
          onCancelar={() => setAcaoSolicitada(null)}
        >
          <p>
            Será criada uma solicitação de <b>{acaoSolicitada ? TITULOS_ACAO[acaoSolicitada] : ''}</b> para
            {' '}<b>{titular?.nome}</b>, que ficará pendente para análise.
          </p>
          {acaoSolicitada === 'ELIMINACAO' && (
            <p>A conclusão pode eliminar dados ou anonimizá-los quando houver registros que precisem ser preservados.</p>
          )}
        </ConfirmDialog>
      </div>
    </Layout>
  );
}
