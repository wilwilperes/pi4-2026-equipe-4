import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../components/ConfirmDialog';
import { AlertaErro } from '../components/EstadosTela';
import { AlertIcon, CheckCircleIcon } from '../components/icons';
import Layout from '../components/Layout';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../services/api';
import { mensagemErro } from '../services/comum';
import { listarDentistasAtivos } from '../services/dentistas';
import {
  enviarRelatoriosDentistas,
  listarPendenciasEmail,
  temEmailValido,
  type PendenciaEmailDentista,
  type ResumoEnvioRelatorios,
} from '../services/relatorios';
import type { Profissional } from '../types';

function isoLocal(data: Date): string {
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
}

function mesAnterior(): { inicio: string; fim: string } {
  const hoje = new Date();
  return {
    inicio: isoLocal(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1)),
    fim: isoLocal(new Date(hoje.getFullYear(), hoje.getMonth(), 0)),
  };
}

function dataBr(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function dataHoraBr(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

const AVISO_SEM_EMAIL =
  'não possui e-mail cadastrado. O envio para este dentista será bloqueado e a pendência ficará registrada para o Administrador.';

export default function EnvioRelatorio() {
  const toast = useToast();
  const periodoPadrao = mesAnterior();

  const [dentistas, setDentistas] = useState<Profissional[]>([]);
  const [carregandoDentistas, setCarregandoDentistas] = useState(true);
  const [erroDentistas, setErroDentistas] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  const [pendencias, setPendencias] = useState<PendenciaEmailDentista[]>([]);
  const [erroPendencias, setErroPendencias] = useState<string | null>(null);

  const [inicio, setInicio] = useState(periodoPadrao.inicio);
  const [fim, setFim] = useState(periodoPadrao.fim);
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [resumo, setResumo] = useState<ResumoEnvioRelatorios | null>(null);

  async function carregarPendencias() {
    try {
      const lista = await listarPendenciasEmail();
      setPendencias(lista);
      setErroPendencias(null);
    } catch (e) {
      setErroPendencias(e instanceof ApiError ? e.message : 'Não foi possível carregar as pendências de e-mail.');
    }
  }

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregandoDentistas(true);
      setErroDentistas(null);
      try {
        const lista = await listarDentistasAtivos();
        if (!ativo) return;
        const ordenada = [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
        setDentistas(ordenada);
        setSelecionados(new Set(ordenada.filter((d) => temEmailValido(d.email)).map((d) => d.id)));
      } catch (e) {
        if (ativo) setErroDentistas(e instanceof ApiError ? e.message : 'Não foi possível carregar a lista de dentistas.');
      } finally {
        if (ativo) setCarregandoDentistas(false);
      }
    }

    async function carregarPendenciasIniciais() {
      try {
        const lista = await listarPendenciasEmail();
        if (!ativo) return;
        setPendencias(lista);
        setErroPendencias(null);
      } catch (e) {
        if (ativo) setErroPendencias(e instanceof ApiError ? e.message : 'Não foi possível carregar as pendências de e-mail.');
      }
    }

    void carregar();
    void carregarPendenciasIniciais();

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  const selecionadosLista = useMemo(
    () => dentistas.filter((d) => selecionados.has(d.id)),
    [dentistas, selecionados],
  );
  const selecionadosSemEmail = selecionadosLista.filter((d) => !temEmailValido(d.email));
  const selecionadosComEmail = selecionadosLista.length - selecionadosSemEmail.length;
  const todosMarcados = dentistas.length > 0 && selecionados.size === dentistas.length;

  function alternar(id: string) {
    setSelecionados((atual) => {
      const novo = new Set(atual);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
    setAviso(null);
  }

  function alternarTodos() {
    setSelecionados(todosMarcados ? new Set() : new Set(dentistas.map((d) => d.id)));
    setAviso(null);
  }

  function solicitarEnvio(e: FormEvent) {
    e.preventDefault();
    if (!inicio || !fim) {
      setAviso('Informe a data inicial e a data final do período.');
      return;
    }
    if (inicio > fim) {
      setAviso('A data inicial deve ser anterior ou igual à data final.');
      return;
    }
    if (selecionadosLista.length === 0) {
      setAviso('Selecione ao menos um dentista ativo para enviar o relatório.');
      return;
    }
    setAviso(null);
    setConfirmar(true);
  }

  async function enviar() {
    setEnviando(true);
    try {
      const resultado = await enviarRelatoriosDentistas({
        inicio: dataBr(inicio),
        fim: dataBr(fim),
        profissionalIds: selecionadosLista.map((d) => d.id),
      });
      setResumo(resultado);
      if (resultado.enviadosComSucesso > 0) {
        toast.sucesso(`${resultado.enviadosComSucesso} relatório(s) enviado(s) com sucesso.`);
      }
      if (resultado.pendenciasSemEmail.length > 0) {
        toast.erro(
          `Envio bloqueado para ${resultado.pendenciasSemEmail.length} dentista(s) sem e-mail cadastrado. A pendência foi registrada.`,
        );
      }
      void carregarPendencias();
    } catch (e) {
      toast.erro(mensagemErro(e, 'enviar os relatórios'));
    } finally {
      setEnviando(false);
      setConfirmar(false);
    }
  }

  const indicadores = resumo
    ? [
        { titulo: 'Dentistas avaliados', valor: resumo.totalProfissionaisAvaliados },
        { titulo: 'Relatórios enviados', valor: resumo.enviadosComSucesso },
        { titulo: 'Sem serviços no período', valor: resumo.ignoradosSemServicos },
        { titulo: 'Bloqueados sem e-mail', valor: resumo.pendenciasSemEmail.length },
      ]
    : [];

  return (
    <Layout
      title="Envio de relatório por e-mail"
      subtitle="Envie aos dentistas o resumo dos atendimentos e repasses do período"
    >
      <div className="report-page">
        <form className="report-filter-card" onSubmit={solicitarEnvio} noValidate aria-labelledby="envio-titulo">
          <h2 id="envio-titulo">Período do relatório</h2>
          <p className="envio-desc">
            O envio automático acontece todo mês. Use esta tela para reenviar ou enviar um período específico.
          </p>

          <div className="report-filter-fields envio-fields">
            <label className="report-field" htmlFor="envio-inicio">
              <span>De</span>
              <input
                id="envio-inicio"
                type="date"
                value={inicio}
                max={fim || undefined}
                onChange={(e) => setInicio(e.target.value)}
              />
            </label>

            <label className="report-field" htmlFor="envio-fim">
              <span>Até</span>
              <input
                id="envio-fim"
                type="date"
                value={fim}
                min={inicio || undefined}
                onChange={(e) => setFim(e.target.value)}
              />
            </label>
          </div>

          <fieldset className="envio-dentistas" disabled={carregandoDentistas || enviando}>
            <legend>
              Dentistas ativos ({selecionadosLista.length} de {dentistas.length} selecionados)
            </legend>

            {carregandoDentistas && <p className="envio-dentistas-vazio">Carregando dentistas…</p>}

            {!carregandoDentistas && dentistas.length === 0 && !erroDentistas && (
              <p className="envio-dentistas-vazio">Nenhum dentista ativo cadastrado.</p>
            )}

            {dentistas.length > 0 && (
              <>
                <label className="checkbox-row envio-dentistas-todos">
                  <input type="checkbox" checked={todosMarcados} onChange={alternarTodos} />
                  Selecionar todos
                </label>
                <ul className="envio-dentistas-lista">
                  {dentistas.map((d) => {
                    const semEmail = !temEmailValido(d.email);
                    return (
                      <li key={d.id} className={semEmail ? 'sem-email' : undefined}>
                        <label className="checkbox-row">
                          <input
                            type="checkbox"
                            checked={selecionados.has(d.id)}
                            onChange={() => alternar(d.id)}
                            aria-describedby={semEmail ? `sem-email-${d.id}` : undefined}
                          />
                          <span className="envio-dentista-nome">{d.nome}</span>
                          {semEmail ? (
                            <span id={`sem-email-${d.id}`} className="envio-dentista-sem-email">
                              <AlertIcon /> Sem e-mail cadastrado
                            </span>
                          ) : (
                            <span className="envio-dentista-email">{d.email}</span>
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </fieldset>

          {selecionadosSemEmail.length > 0 && (
            <div className="envio-aviso-sem-email" role="alert">
              <AlertIcon className="proc-alert-icon" />
              <div>
                {selecionadosSemEmail.length === 1 ? (
                  <p>
                    <b>{selecionadosSemEmail[0].nome}</b> {AVISO_SEM_EMAIL}
                  </p>
                ) : (
                  <p>
                    <b>{selecionadosSemEmail.length} dentistas selecionados</b> não possuem e-mail cadastrado. O envio
                    para eles será bloqueado e as pendências ficarão registradas para o Administrador.
                  </p>
                )}
                <p>Atualize o cadastro do dentista para que ele receba o relatório.</p>
              </div>
            </div>
          )}

          <div className="repasses-filtros-acoes">
            <button
              type="submit"
              className="repasses-btn-aplicar"
              disabled={enviando || carregandoDentistas || selecionadosLista.length === 0}
            >
              {enviando ? 'Enviando…' : 'Enviar relatórios'}
            </button>
          </div>
        </form>

        <div className="repasses-avisos">
          {erroDentistas && (
            <AlertaErro mensagem={erroDentistas} onTentarNovamente={() => setTentativa((n) => n + 1)} />
          )}
          {aviso && <AlertaErro mensagem={aviso} />}
        </div>

        {resumo && (
          <section className="envio-resultado" aria-labelledby="envio-resultado-titulo" aria-live="polite">
            <h2 id="envio-resultado-titulo">
              Resultado do envio — {resumo.periodo.inicio} a {resumo.periodo.fim}
            </h2>

            <div className="dash-stats envio-stats">
              {indicadores.map((i) => (
                <article key={i.titulo} className="dash-stat">
                  <h3 className="dash-stat-title">{i.titulo}</h3>
                  <p className="dash-stat-value">{i.valor}</p>
                </article>
              ))}
            </div>

            {resumo.enviadosComSucesso === 0 && resumo.pendenciasSemEmail.length === 0 && (
              <div className="proc-empty envio-vazio">
                <span className="proc-empty-icon">
                  <CheckCircleIcon />
                </span>
                <h3>Nenhum relatório enviado</h3>
                <p>Nenhum dentista selecionado teve serviços registrados no período.</p>
              </div>
            )}

            {resumo.enviados && resumo.enviados.length > 0 && (
              <div className="envio-enviados">
                <h3>
                  <CheckCircleIcon />
                  Relatórios enviados ({resumo.enviados.length})
                </h3>
                <ul>
                  {resumo.enviados.map((e) => (
                    <li key={e.profissionalId}>
                      <b>{e.nome}</b>
                      <span>{e.destinatario}</span>
                      <span>{dataHoraBr(e.enviadoEm)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {resumo.pendenciasSemEmail.length > 0 && (
              <div className="envio-pendencias">
                <h3>
                  <AlertIcon className="proc-alert-icon" />
                  Envio bloqueado ({resumo.pendenciasSemEmail.length})
                </h3>
                <p>
                  Os dentistas abaixo não receberam o relatório porque não têm e-mail cadastrado. A pendência foi
                  registrada. Atualize o cadastro e envie novamente.
                </p>
                <ul>
                  {resumo.pendenciasSemEmail.map((p) => (
                    <li key={p.profissionalId}>
                      <b>{p.nome}</b>
                      <span>{p.motivo}</span>
                      <Link to={`/dentistas/${p.profissionalId}`}>Atualizar cadastro</Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        <section className="envio-resultado" aria-labelledby="envio-pendencias-titulo">
          <h2 id="envio-pendencias-titulo">Pendências de e-mail</h2>
          {erroPendencias && <AlertaErro mensagem={erroPendencias} onTentarNovamente={() => void carregarPendencias()} />}
          {!erroPendencias && pendencias.length === 0 && (
            <p className="envio-desc">Todos os dentistas ativos têm e-mail cadastrado.</p>
          )}
          {pendencias.length > 0 && (
            <div className="envio-pendencias">
              <h3>
                <AlertIcon className="proc-alert-icon" />
                Dentistas ativos sem e-mail ({pendencias.length})
              </h3>
              <p>Estes dentistas não recebem o relatório até que um e-mail seja cadastrado.</p>
              <ul>
                {pendencias.map((p) => (
                  <li key={p.profissionalId}>
                    <b>{p.nome}</b>
                    <span>CRO {p.cro}</span>
                    <span>
                      {p.ultimaPendenciaEm
                        ? `Última tentativa bloqueada em ${dataHoraBr(p.ultimaPendenciaEm)}`
                        : 'Nenhuma tentativa de envio registrada'}
                    </span>
                    <Link to={`/dentistas/${p.profissionalId}`}>Atualizar cadastro</Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        aberto={confirmar}
        titulo="Enviar relatórios?"
        tipo="aviso"
        confirmarLabel="Sim, enviar"
        processando={enviando}
        processandoLabel="Enviando…"
        onConfirmar={enviar}
        onCancelar={() => setConfirmar(false)}
      >
        <p>
          {selecionadosComEmail === 1 ? '1 dentista selecionado receberá' : `${selecionadosComEmail} dentistas selecionados receberão`}{' '}
          por e-mail o resumo dos atendimentos e repasses de <b>{dataBr(inicio)}</b> a <b>{dataBr(fim)}</b>, se houver
          serviços no período.
        </p>
        {selecionadosSemEmail.length > 0 && (
          <p>
            <b>Atenção:</b> o envio será bloqueado para {selecionadosSemEmail.map((d) => d.nome).join(', ')} por falta
            de e-mail cadastrado, e a pendência será registrada.
          </p>
        )}
      </ConfirmDialog>
    </Layout>
  );
}
