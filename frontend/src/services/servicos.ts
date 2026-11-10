
import { api } from './api';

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
  formaPagamento: string;
  valorBruto: number;
  taxaDesconto: number;
  valorLiquido: number;
  insumosClinica: boolean;
  percentualAplicado: number;
  valorProfissional: number;
  valorClinica: number;
  statusRepasse: 'PENDENTE' | 'PAGO' | 'ESTORNADO';
  dataRepasse: string | null;
  cancelado: boolean;
}

export interface ListaServicos {
  total: number;
  servicos: ServicoAtendimento[];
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
): Promise<ListaServicos> {
  return api.get<ListaServicos>(
    `/repasses/pendentes${montarQuery(filtros)}`,
  );
}

export function quitarRepasse(servicoId: string): Promise<ServicoAtendimento> {
  return api.patch<ServicoAtendimento>(`/repasses/pay-repasse/${servicoId}`);
}
