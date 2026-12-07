import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../services/api';
import { mensagemErro } from '../services/comum';
import {
  enviarRelatoriosDentistas,
  gerarRelatorioFinanceiro,
  temEmailValido,
  type RelatorioFinanceiro,
  type ResumoEnvioRelatorios,
} from '../services/relatorios';
import { formatarMoeda, ROTULO_STATUS_REPASSE } from '../services/servicos';
import type { Profissional } from '../types';
import { AlertIcon, CloseIcon } from './icons';

const CAMPOS_OBRIGATORIOS = 'O preenchimento de todos os campos é obrigatório!';
const PERIODO_INVALIDO = 'A data inicial deve ser anterior ou igual à data final.';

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

function montarPrevia(dentista: Profissional, relatorio: RelatorioFinanceiro): string {
  const { servicos } = relatorio;
  const pacientes = new Set(servicos.map((s) => s.pacienteId)).size;
  const procedimentos = new Set(servicos.map((s) => s.procedure.id)).size;

  const linhas = [
    'RELATÓRIO DE DESEMPENHO POR PERÍODO',
    `Período: ${relatorio.periodo.inicio} a ${relatorio.periodo.fim}`,
    `Dentista: ${dentista.nome} (CRO: ${dentista.cro})`,
    '',
    'RESUMO GERAL',
    `Atendimentos realizados: ${relatorio.quantidadeServicos}`,
    `Pacientes atendidos: ${pacientes}`,
    `Procedimentos diferentes: ${procedimentos}`,
    '',
    'VALORES',
    `Total líquido dos serviços: ${formatarMoeda(relatorio.totalLiquido)}`,
    `Repasses pagos: ${formatarMoeda(relatorio.totalRepassesPagos)}`,
    `Repasses pendentes: ${formatarMoeda(relatorio.totalRepassesPendentes)}`,
  ];

  if (servicos.length > 0) {
    linhas.push('', 'ATENDIMENTOS');
    for (const s of servicos) {
      linhas.push(
        `${s.dataAtendimento} · ${s.pacienteNome} · ${s.procedure.nome} · Repasse ${formatarMoeda(s.valorProfissional)} (${ROTULO_STATUS_REPASSE[s.statusRepasse]})`,
      );
    }
  }

  return linhas.join('\n');
}

function bloqueioEnvio(dentista: Profissional, relatorio: RelatorioFinanceiro | null): string | null {
  if (!dentista.ativo) return 'Dentistas desativados não recebem relatório.';
  if (!temEmailValido(dentista.email)) return 'Cadastre um e-mail para o dentista antes de enviar o relatório.';
  if (relatorio && relatorio.quantidadeServicos === 0) {
    return 'Não há atendimentos no período selecionado, então nenhum e-mail seria enviado.';
  }
  return null;
}

function motivoNaoEnviado(resultado: ResumoEnvioRelatorios): string {
  if (resultado.ignoradosInativos > 0) return 'O dentista está desativado e não recebeu o relatório.';
  if (resultado.pendenciasSemEmail.length > 0) return 'O dentista não tem e-mail cadastrado. A pendência foi registrada.';
  if (resultado.ignoradosSemServicos > 0) return 'Não há atendimentos no período, então o relatório não foi enviado.';
  return 'O relatório não foi enviado. Tente novamente.';
}

interface EnvioRelatorioModalProps {
  dentista: Profissional;
  periodoInicial?: { inicio: string; fim: string };
  onFechar: () => void;
}

export default function EnvioRelatorioModal({ dentista, periodoInicial, onFechar }: EnvioRelatorioModalProps) {
  const toast = useToast();

  const [inicio, setInicio] = useState(() => periodoInicial?.inicio ?? mesAnterior().inicio);
  const [fim, setFim] = useState(() => periodoInicial?.fim ?? mesAnterior().fim);
  const [tentouEnviar, setTentouEnviar] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const [relatorio, setRelatorio] = useState<RelatorioFinanceiro | null>(null);
  const [carregandoPrevia, setCarregandoPrevia] = useState(false);
  const [erroPrevia, setErroPrevia] = useState<string | null>(null);

  const inicioRef = useRef<HTMLInputElement>(null);

  const camposPreenchidos = Boolean(inicio && fim);
  const periodoValido = camposPreenchidos && inicio <= fim;

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    inicioRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      anterior?.focus?.();
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !enviando) onFechar();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [enviando, onFechar]);

  useEffect(() => {
    if (!periodoValido) return;
    let ativo = true;

    async function carregarPrevia() {
      setCarregandoPrevia(true);
      setErroPrevia(null);
      try {
        const resultado = await gerarRelatorioFinanceiro({
          inicio: dataBr(inicio),
          fim: dataBr(fim),
          profissionalId: dentista.id,
        });
        if (ativo) setRelatorio(resultado);
      } catch (e) {
        if (!ativo) return;
        setRelatorio(null);
        setErroPrevia(e instanceof ApiError ? e.message : 'Não foi possível gerar a prévia.');
      } finally {
        if (ativo) setCarregandoPrevia(false);
      }
    }

    void carregarPrevia();

    return () => {
      ativo = false;
    };
  }, [dentista.id, inicio, fim, periodoValido]);

  const relatorioAtual = periodoValido ? relatorio : null;
  const bloqueio = bloqueioEnvio(dentista, carregandoPrevia ? null : relatorioAtual);

  let alerta: string | null = erroEnvio;
  if (tentouEnviar && !camposPreenchidos) alerta = CAMPOS_OBRIGATORIOS;
  else if (camposPreenchidos && !periodoValido) alerta = PERIODO_INVALIDO;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setTentouEnviar(true);
    setErroEnvio(null);
    if (!periodoValido || bloqueio || carregandoPrevia) return;

    setEnviando(true);
    try {
      const resultado = await enviarRelatoriosDentistas({
        inicio: dataBr(inicio),
        fim: dataBr(fim),
        profissionalId: dentista.id,
      });
      if (resultado.enviadosComSucesso > 0) {
        toast.sucesso(`Relatório enviado para ${dentista.email}.`);
        onFechar();
        return;
      }
      setErroEnvio(motivoNaoEnviado(resultado));
    } catch (erro) {
      setErroEnvio(mensagemErro(erro, 'enviar o relatório'));
    }
    setEnviando(false);
  }

  const obrigatorio = tentouEnviar && (
    <span className="req" aria-hidden="true">
      {' '}
      *
    </span>
  );

  return (
    <div className="modal-backdrop" onMouseDown={() => !enviando && onFechar()}>
      <form
        className="modal envio-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="envio-modal-titulo"
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={enviar}
        noValidate
      >
        <button
          type="button"
          className="envio-modal-fechar"
          onClick={onFechar}
          disabled={enviando}
          aria-label="Fechar"
        >
          <CloseIcon />
        </button>

        <h2 id="envio-modal-titulo" className="envio-modal-titulo">
          Relatório de desempenho por período
        </h2>

        {alerta && (
          <p className="envio-modal-alerta" role="alert">
            <AlertIcon />
            {alerta}
          </p>
        )}

        <fieldset className="envio-modal-periodo" disabled={enviando}>
          <legend>Período</legend>
          <label htmlFor="envio-modal-inicio">
            <span>
              De{obrigatorio}
            </span>
            <input
              ref={inicioRef}
              id="envio-modal-inicio"
              type="date"
              value={inicio}
              max={fim || undefined}
              required
              aria-invalid={tentouEnviar && (!inicio || !periodoValido)}
              onChange={(e) => {
                setInicio(e.target.value);
                setErroEnvio(null);
              }}
            />
          </label>
          <label htmlFor="envio-modal-fim">
            <span>
              Até{obrigatorio}
            </span>
            <input
              id="envio-modal-fim"
              type="date"
              value={fim}
              min={inicio || undefined}
              required
              aria-invalid={tentouEnviar && (!fim || !periodoValido)}
              onChange={(e) => {
                setFim(e.target.value);
                setErroEnvio(null);
              }}
            />
          </label>
        </fieldset>

        <section className="envio-modal-resumo" aria-labelledby="envio-modal-resumo-titulo">
          <h3 id="envio-modal-resumo-titulo">Resumo</h3>
          <p className="envio-modal-dica">Prévia do e-mail{dentista.email ? ` para ${dentista.email}` : ''}.</p>

          {periodoValido && (
            <div className="envio-modal-previa" aria-live="polite" aria-busy={carregandoPrevia} tabIndex={0}>
              {carregandoPrevia && 'Gerando prévia…'}
              {!carregandoPrevia && erroPrevia && erroPrevia}
              {!carregandoPrevia && !erroPrevia && relatorioAtual && montarPrevia(dentista, relatorioAtual)}
            </div>
          )}

          {bloqueio && <p className="envio-modal-bloqueio">{bloqueio}</p>}
        </section>

        <div className="envio-modal-acoes">
          <button
            type="submit"
            className="envio-modal-enviar"
            disabled={enviando || carregandoPrevia || Boolean(bloqueio) || Boolean(erroPrevia)}
          >
            {enviando ? 'Enviando…' : 'Enviar relatório'}
          </button>
        </div>
      </form>
    </div>
  );
}
