import { api } from './api';
import type { ServicoAtendimento } from './servicos';

export interface RelatorioFinanceiro {
  periodo: { inicio: string; fim: string };
  quantidadeServicos: number;
  totalLiquido: number;
  totalClinica: number;
  totalProfissionais: number;
  totalRepassesPagos: number;
  totalRepassesPendentes: number;
  servicos: ServicoAtendimento[];
  mensagem?: string;
}

export function gerarRelatorioFinanceiro(filtros: EnvioRelatorioFiltros): Promise<RelatorioFinanceiro> {
  const params = new URLSearchParams({ inicio: filtros.inicio, fim: filtros.fim });
  if (filtros.profissionalId) params.set('profissionalId', filtros.profissionalId);
  return api.get<RelatorioFinanceiro>(`/relatorios/get-financial-report?${params.toString()}`);
}

export interface EnvioRelatorioFiltros {
  inicio: string;
  fim: string;
  profissionalId?: string;
}

export interface EnvioRelatoriosPayload {
  inicio: string;
  fim: string;
  profissionalId?: string;
  profissionalIds?: string[];
}

export interface PendenciaEnvio {
  profissionalId: string;
  nome: string;
  motivo: string;
  registradoEm?: string;
}

export interface EnvioRealizado {
  profissionalId: string;
  nome: string;
  destinatario: string;
  enviadoEm: string;
}

export interface PendenciaEmailDentista {
  profissionalId: string;
  nome: string;
  cro: string;
  motivo: string;
  ultimaPendenciaEm: string | null;
}

export interface ResumoEnvioRelatorios {
  periodo: { inicio: string; fim: string };
  totalProfissionaisAvaliados: number;
  enviadosComSucesso: number;
  ignoradosSemServicos: number;
  ignoradosInativos: number;
  enviados?: EnvioRealizado[];
  pendenciasSemEmail: PendenciaEnvio[];
}

export function enviarRelatoriosDentistas(payload: EnvioRelatoriosPayload): Promise<ResumoEnvioRelatorios> {
  return api.post<ResumoEnvioRelatorios>('/relatorios/send-dentist-reports', payload);
}

export function listarPendenciasEmail(): Promise<PendenciaEmailDentista[]> {
  return api.get<PendenciaEmailDentista[]>('/relatorios/dentist-report-pendencies');
}

export function temEmailValido(email?: string | null): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email?.trim() ?? '');
}

export interface AtendimentoFechamento {
  id: string;
  procedimento: string;
  paciente: string;
  valorServico: number;
  valorRepasse: number;
  statusRepasse: 'PENDENTE' | 'PAGO' | 'ESTORNADO';
}

export interface FechamentoDiario {
  data: string;
  profissional: { id: string; nome: string | null };
  quantidadeAtendimentos: number;
  totalGerado: number;
  valorLiquidoRepasse: number;
  atendimentos: AtendimentoFechamento[];
  mensagem?: string;
}

export function consultarFechamentoDiario(data: string, profissionalId: string): Promise<FechamentoDiario> {
  const params = new URLSearchParams({ data, profissionalId });
  return api.get<FechamentoDiario>(`/relatorios/get-daily-closing?${params.toString()}`);
}
