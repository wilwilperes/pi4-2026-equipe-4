
import { api } from './api';
import type { FormaPagamento, RepasseAtendimento, StatusPagamento, StatusRepasse } from '../types';

export interface ServicoAtendimento {
  id: string;
  dataAtendimento: string;
  professional: {
    id: string;
    nome: string;
  };
  procedure: {
    id: string;
    nome: string;
  };
  pacienteId: string;
  pacienteNome: string;
  pacienteCpf: string;
  pacienteTipo: string;
  formaPagamento: FormaPagamento;
  valorBruto: number;
  taxaDesconto: number;
  valorLiquido: number;
  valorPago: number;
  statusPagamento: StatusPagamento;
  clienteQuitou: boolean;
  insumosClinica: boolean;
  percentualAplicado: number;
  valorProfissional: number;
  valorClinica: number;
  statusRepasse: StatusRepasse;
  dataRepasse: string | null;
  cancelado: boolean;
  repasses?: RepasseAtendimento[];
  /** Presente nos itens da lista de repasses pendentes: id do serviço ao qual o repasse pertence. */
  servicoRealizadoId?: string;
}

export interface RepassePendenteItem {
  id: string;
  servicoRealizadoId: string;
  dataAtendimento: string;
  dataGeracao: string;
  professional: { id: string; nome: string };
  procedure: { id: string; nome: string };
  pacienteNome: string;
  valorBaseRecebido: number;
  percentualAplicado: number;
  valorProfissional: number;
  valorClinica: number;
  status: 'PENDENTE' | 'PAGO' | 'ESTORNADO';
  dataPagamento: string | null;
  pacienteTipo?: string;
  formaPagamento?: string;
  valorBruto?: number;
  taxaDesconto?: number;
  valorLiquido?: number;
}

export type RepasseItem = RepasseAtendimento;

export interface ListaServicos {
  total: number;
  servicos: ServicoAtendimento[];
  mensagem?: string;
}

export interface ListaRepassesPendentes {
  total: number;
  repasses: RepassePendenteItem[];
  mensagem?: string;
}

export interface FiltrosServicos {
  inicio?: string;
  fim?: string;
  profissionalId?: string;
  procedimentoId?: string;
  statusRepasse?: 'PENDENTE' | 'PAGO' | 'ESTORNADO';
}

function montarQuery(filtros?: FiltrosServicos): string {
  if (!filtros) return '';

  const params = new URLSearchParams();

  Object.entries(filtros).forEach(([chave, valor]) => {
    if (valor) params.set(chave, valor);
  });

  const query = params.toString();
  return query ? `?${query}` : '';
}

export function listarServicos(
  filtros?: FiltrosServicos,
): Promise<ListaServicos> {
  return api.get<ListaServicos>(`/servicos${montarQuery(filtros)}`);
}

export function listarRepassesPendentes(
  filtros?: Pick<FiltrosServicos, 'inicio' | 'fim' | 'profissionalId'>,
): Promise<ListaRepassesPendentes> {
  return api.get<ListaRepassesPendentes>(
    `/repasses/pendentes${montarQuery(filtros)}`,
  );

  if (Array.isArray(resposta.repasses)) {
    const convertidos: ServicoAtendimento[] = resposta.repasses.map((r) => ({
      id: r.id,
      servicoRealizadoId: r.servicoRealizadoId,
      dataAtendimento: r.dataAtendimento,
      professional: r.professional,
      procedure: r.procedure,
      pacienteId: '',
      pacienteNome: r.pacienteNome,
      pacienteCpf: '',
      pacienteTipo: (r.pacienteTipo ?? 'PARTICULAR') as ServicoAtendimento['pacienteTipo'],
      formaPagamento: (r.formaPagamento ?? 'PIX') as ServicoAtendimento['formaPagamento'],
      valorBruto: r.valorBruto ?? r.valorBaseRecebido,
      taxaDesconto: r.taxaDesconto ?? 0,
      valorLiquido: r.valorLiquido ?? r.valorBaseRecebido,
      valorPago: r.valorBaseRecebido,
      statusPagamento: 'PAGO',
      clienteQuitou: true,
      insumosClinica: false,
      percentualAplicado: r.percentualAplicado,
      valorProfissional: r.valorProfissional,
      valorClinica: r.valorClinica,
      statusRepasse: r.status,
      dataRepasse: r.dataPagamento,
      cancelado: false,
    }));

    return {
      total: resposta.total,
      servicos: convertidos,
      repasses: resposta.repasses,
      mensagem: resposta.mensagem,
    };
  }

  // Garante que 'servicos' nunca seja undefined mesmo em respostas inesperadas
  return { ...resposta, servicos: resposta.servicos ?? [] };
}

export function buscarServico(id: string): Promise<ServicoAtendimento> {
  return api.get<ServicoAtendimento>(`/appointments/get-appointment/${id}`);
}

export function cancelarServico(id: string): Promise<{ id: string; cancelado: boolean }> {
  return api.patch<{ id: string; cancelado: boolean }>(`/appointments/cancel-appointment/${id}`);
}

export function pagarRepasse(id: string): Promise<ServicoAtendimento> {
  return api.patch<ServicoAtendimento>(`/repasses/pay-repasse/${id}`);
}

export interface DadosPagamentoPaciente {
  valorPago: number;
  formaPagamento: FormaPagamento;
  dataPagamento?: string;
}

export function registrarPagamentoPaciente(
  id: string,
  dados: DadosPagamentoPaciente,
): Promise<ServicoAtendimento> {
  return api.post<ServicoAtendimento>(`/appointments/register-service-payment/${id}`, dados);
}

export function estornarRepasse(id: string, motivo: string): Promise<ServicoAtendimento> {
  return api.patch<ServicoAtendimento>(`/repasses/revert-repasse/${id}`, { motivo });
}

export type AcaoServico = 'pagar' | 'estornar' | 'cancelar';

export function acoesDisponiveis(servico: ServicoAtendimento): AcaoServico[] {
  if (servico.cancelado) return [];
  if (servico.statusRepasse === 'PENDENTE') return ['pagar', 'cancelar'];
  if (servico.statusRepasse === 'PAGO') return ['estornar'];
  return ['cancelar'];
}

export const ROTULO_STATUS_REPASSE: Record<ServicoAtendimento['statusRepasse'], string> = {
  PENDENTE: 'Pendente',
  PAGO: 'Pago',
  ESTORNADO: 'Estornado',
};

export const ROTULO_STATUS_PAGAMENTO: Record<StatusPagamento, string> = {
  PENDENTE: 'Pendente',
  PARCIAL: 'Parcial',
  PAGO: 'Pago',
};

export const ROTULO_FORMA_PAGAMENTO: Record<string, string> = {
  PIX: 'PIX',
  DINHEIRO: 'Dinheiro',
  CARTAO_DEBITO: 'Cartão de débito',
  CARTAO_CREDITO: 'Cartão de crédito',
  CONVENIO: 'Convênio',
  BOLETO: 'Boleto',
};

export const ROTULO_FORMA_PAGAMENTO_CURTO: Record<string, string> = {
  PIX: 'PIX',
  DINHEIRO: 'Dinheiro',
  CARTAO_DEBITO: 'Débito',
  CARTAO_CREDITO: 'Crédito',
  CONVENIO: '-',
  BOLETO: 'Boleto',
};

export const ROTULO_TIPO_PACIENTE: Record<string, string> = {
  PARTICULAR: 'Particular',
  CONVENIO: 'Convênio',
};

export function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
