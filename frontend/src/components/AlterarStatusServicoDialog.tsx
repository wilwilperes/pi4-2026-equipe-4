import { useEffect, useRef, useState } from 'react';
import { mensagemErro } from '../services/comum';
import {
  acoesDisponiveis,
  cancelarServico,
  estornarRepasse,
  formatarMoeda,
  pagarRepasse,
  type AcaoServico,
  type ServicoAtendimento,
} from '../services/servicos';

const MOTIVO_MINIMO = 5;

const OPCOES: Record<AcaoServico, { titulo: string; sucesso: string; verbo: string }> = {
  pagar: { titulo: 'Marcar repasse como pago', sucesso: 'Repasse marcado como pago.', verbo: 'pagar o repasse' },
  estornar: { titulo: 'Estornar repasse', sucesso: 'Repasse estornado com sucesso.', verbo: 'estornar o repasse' },
  cancelar: { titulo: 'Cancelar serviço', sucesso: 'Serviço cancelado com sucesso.', verbo: 'cancelar o serviço' },
};

function descricao(acao: AcaoServico, servico: ServicoAtendimento) {
  if (acao === 'pagar') {
    return `Registra hoje o pagamento de ${formatarMoeda(servico.valorProfissional)} a ${servico.professional.nome}.`;
  }
  if (acao === 'estornar') return 'O repasse já pago passa a constar como estornado. Informe o motivo.';
  return 'O serviço deixa de constar nos históricos e não gera repasse. Não pode ser desfeito.';
}

interface AlterarStatusServicoDialogProps {
  servico: ServicoAtendimento;
  repasseId?: string;
  aberto: boolean;
  onFechar: () => void;
  onConcluido: (servico: ServicoAtendimento, mensagem: string) => void;
}

export default function AlterarStatusServicoDialog({
  servico,
  repasseId,
  aberto,
  onFechar,
  onConcluido,
}: AlterarStatusServicoDialogProps) {
  const acoes = acoesDisponiveis(servico);
  const [acao, setAcao] = useState<AcaoServico | null>(acoes.length === 1 ? acoes[0] : null);
  const [motivo, setMotivo] = useState('');
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const cancelarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const anterior = document.activeElement as HTMLElement | null;
    cancelarRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      anterior?.focus?.();
    };
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !processando) onFechar();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [aberto, processando, onFechar]);

  if (!aberto) return null;

  const motivoValido = motivo.trim().length >= MOTIVO_MINIMO;

  async function confirmar() {
    if (!acao) {
      setErro('Selecione o novo status.');
      return;
    }
    if (acao === 'estornar' && !motivoValido) {
      setErro(`Informe o motivo do estorno com pelo menos ${MOTIVO_MINIMO} caracteres.`);
      return;
    }

    setProcessando(true);
    setErro(null);
    try {
      let atualizado: ServicoAtendimento;
      if (acao === 'cancelar') {
        await cancelarServico(servico.id);
        atualizado = { ...servico, cancelado: true };
      } else if (acao === 'pagar') {
        atualizado = await pagarRepasse(repasseId ?? servico.id);
      } else {
        atualizado = await estornarRepasse(servico.id, motivo.trim());
      }
      onConcluido(atualizado, OPCOES[acao].sucesso);
    } catch (e) {
      setErro(mensagemErro(e, OPCOES[acao].verbo));
      setProcessando(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={() => !processando && onFechar()}>
      <div
        className="modal status-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="status-modal-titulo"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id="status-modal-titulo" className="modal-title">
          Alterar status
        </h2>

        <fieldset className="status-modal-opcoes" disabled={processando}>
          <legend className="sr-only">Novo status</legend>
          {acoes.map((opcao) => (
            <label key={opcao} className={'status-modal-opcao' + (acao === opcao ? ' selecionada' : '')}>
              <input
                type="radio"
                name="acao-servico"
                value={opcao}
                checked={acao === opcao}
                onChange={() => {
                  setAcao(opcao);
                  setErro(null);
                }}
              />
              <span>
                <b>{OPCOES[opcao].titulo}</b>
                <small>{descricao(opcao, servico)}</small>
              </span>
            </label>
          ))}
        </fieldset>

        {acao === 'estornar' && (
          <textarea
            className="servico-modal-motivo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Motivo do estorno"
            rows={3}
            maxLength={500}
            disabled={processando}
            aria-label="Motivo do estorno"
            aria-invalid={Boolean(erro) && !motivoValido}
          />
        )}

        {erro && (
          <p className="servico-modal-erro" role="alert">
            {erro}
          </p>
        )}

        <div className="modal-actions">
          <button ref={cancelarRef} type="button" className="btn-secondary" onClick={onFechar} disabled={processando}>
            Cancelar
          </button>
          <button
            type="button"
            className={acao === 'cancelar' ? 'btn-danger' : 'repasses-btn-aplicar status-modal-confirmar'}
            onClick={confirmar}
            disabled={processando}
          >
            {processando ? 'Salvando…' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}
