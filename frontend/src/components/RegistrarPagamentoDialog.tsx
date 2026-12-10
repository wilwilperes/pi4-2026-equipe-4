import { useState } from 'react';
import { mensagemErro } from '../services/comum';
import {
  formatarMoeda,
  registrarPagamentoPaciente,
  ROTULO_FORMA_PAGAMENTO,
  type ServicoAtendimento,
} from '../services/servicos';
import type { FormaPagamento } from '../types';

interface RegistrarPagamentoDialogProps {
  servico: ServicoAtendimento;
  aberto: boolean;
  onFechar: () => void;
  onConcluido: (servico: ServicoAtendimento) => void;
}

const FORMAS_PAGAMENTO: FormaPagamento[] = [
  'PIX',
  'DINHEIRO',
  'CARTAO_DEBITO',
  'CARTAO_CREDITO',
  'CONVENIO',
  'BOLETO',
];

function dataParaApi(data: string): string | undefined {
  if (!data) return undefined;
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano}`;
}

export default function RegistrarPagamentoDialog({
  servico,
  aberto,
  onFechar,
  onConcluido,
}: RegistrarPagamentoDialogProps) {
  const saldoDevedor = Math.max(servico.valorLiquido - servico.valorPago, 0);
  const [valorPago, setValorPago] = useState(String(saldoDevedor.toFixed(2)));
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>(servico.formaPagamento);
  const [dataPagamento, setDataPagamento] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [processando, setProcessando] = useState(false);

  if (!aberto) return null;

  async function confirmar() {
    const valor = Number(valorPago);
    if (!Number.isFinite(valor) || valor <= 0 || valor > saldoDevedor) {
      setErro(`Informe um valor maior que zero e até ${formatarMoeda(saldoDevedor)}.`);
      return;
    }

    setProcessando(true);
    setErro(null);
    try {
      const data = dataParaApi(dataPagamento);
      const atualizado = await registrarPagamentoPaciente(servico.id, {
        valorPago: valor,
        formaPagamento,
        ...(data ? { dataPagamento: data } : {}),
      });
      onConcluido(atualizado);
    } catch (e) {
      setErro(mensagemErro(e, 'registrar o pagamento do paciente'));
      setProcessando(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={() => !processando && onFechar()}>
      <div
        className="modal status-modal pagamento-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pagamento-modal-titulo"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id="pagamento-modal-titulo" className="modal-title">Registrar pagamento do paciente</h2>
        <p className="pagamento-modal-saldo">Saldo devedor: <strong>{formatarMoeda(saldoDevedor)}</strong></p>

        <label className="pagamento-modal-campo">
          <span>Valor recebido</span>
          <input
            type="number"
            min="0.01"
            max={saldoDevedor}
            step="0.01"
            value={valorPago}
            onChange={(event) => setValorPago(event.target.value)}
            disabled={processando}
          />
        </label>

        <label className="pagamento-modal-campo">
          <span>Forma de pagamento</span>
          <select
            value={formaPagamento}
            onChange={(event) => {
              const selecionada = FORMAS_PAGAMENTO.find((forma) => forma === event.target.value);
              if (selecionada) setFormaPagamento(selecionada);
            }}
            disabled={processando}
          >
            {FORMAS_PAGAMENTO.map((forma) => (
              <option key={forma} value={forma}>{ROTULO_FORMA_PAGAMENTO[forma]}</option>
            ))}
          </select>
        </label>

        <label className="pagamento-modal-campo">
          <span>Data do pagamento (opcional)</span>
          <input
            type="date"
            value={dataPagamento}
            onChange={(event) => setDataPagamento(event.target.value)}
            disabled={processando}
          />
        </label>

        {erro && <p className="servico-modal-erro" role="alert">{erro}</p>}

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onFechar} disabled={processando}>
            Cancelar
          </button>
          <button
            type="button"
            className="repasses-btn-aplicar status-modal-confirmar"
            onClick={confirmar}
            disabled={processando}
          >
            {processando ? 'Salvando…' : 'Registrar pagamento'}
          </button>
        </div>
      </div>
    </div>
  );
}
