import { useEffect, useState, type FormEvent } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import { AlertaErro } from '../components/EstadosTela';
import { AlertIcon, CheckCircleIcon } from '../components/icons';
import Layout from '../components/Layout';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../services/api';
import { mensagemErro } from '../services/comum';
import { listarDentistasAtivos } from '../services/dentistas';
import { enviarRelatoriosDentistas, type ResumoEnvioRelatorios } from '../services/relatorios';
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

export default function EnvioRelatorio() {
  const toast = useToast();
  const periodoPadrao = mesAnterior();

  const [dentistas, setDentistas] = useState<Profissional[]>([]);
  const [carregandoDentistas, setCarregandoDentistas] = useState(true);
  const [erroDentistas, setErroDentistas] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  const [inicio, setInicio] = useState(periodoPadrao.inicio);
  const [fim, setFim] = useState(periodoPadrao.fim);
  const [profissionalId, setProfissionalId] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [resumo, setResumo] = useState<ResumoEnvioRelatorios | null>(null);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregandoDentistas(true);
      setErroDentistas(null);
      try {
        const lista = await listarDentistasAtivos();
        if (ativo) setDentistas([...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')));
      } catch (e) {
        if (ativo) setErroDentistas(e instanceof ApiError ? e.message : 'Não foi possível carregar a lista de dentistas.');
      } finally {
        if (ativo) setCarregandoDentistas(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  const dentistaSelecionado = dentistas.find((d) => d.id === profissionalId);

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
    setAviso(null);
    setConfirmar(true);
  }

  async function enviar() {
    setEnviando(true);
    try {
      const resultado = await enviarRelatoriosDentistas({
        inicio: dataBr(inicio),
        fim: dataBr(fim),
        profissionalId: profissionalId || undefined,
      });
      setResumo(resultado);
      if (resultado.enviadosComSucesso > 0) {
        toast.sucesso(`${resultado.enviadosComSucesso} relatório(s) enviado(s) com sucesso.`);
      }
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
        { titulo: 'Dentistas inativos', valor: resumo.ignoradosInativos },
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

            <label className="report-field" htmlFor="envio-dentista">
              <span>Dentista</span>
              <select
                id="envio-dentista"
                value={profissionalId}
                disabled={carregandoDentistas}
                onChange={(e) => setProfissionalId(e.target.value)}
              >
                <option value="">{carregandoDentistas ? 'Carregando…' : 'Todos os dentistas ativos'}</option>
                {dentistas.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nome}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="repasses-filtros-acoes">
            <button type="submit" className="repasses-btn-aplicar" disabled={enviando}>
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
                <p>Nenhum dentista ativo teve serviços registrados no período selecionado.</p>
              </div>
            )}

            {resumo.pendenciasSemEmail.length > 0 && (
              <div className="envio-pendencias">
                <h3>
                  <AlertIcon className="proc-alert-icon" />
                  Pendências ({resumo.pendenciasSemEmail.length})
                </h3>
                <p>Os dentistas abaixo não receberam o relatório. Atualize o cadastro e envie novamente.</p>
                <ul>
                  {resumo.pendenciasSemEmail.map((p) => (
                    <li key={p.profissionalId}>
                      <b>{p.nome}</b>
                      <span>{p.motivo}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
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
          {dentistaSelecionado ? (
            <>
              <b>{dentistaSelecionado.nome}</b> receberá
            </>
          ) : (
            'Os dentistas ativos com serviços no período receberão'
          )}{' '}
          por e-mail o resumo dos atendimentos e repasses de <b>{dataBr(inicio)}</b> a <b>{dataBr(fim)}</b>.
        </p>
      </ConfirmDialog>
    </Layout>
  );
}
