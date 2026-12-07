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

export interface PendenciaEnvio {
  profissionalId: string;
  nome: string;
  motivo: string;
}

export interface ResumoEnvioRelatorios {
  periodo: { inicio: string; fim: string };
  totalProfissionaisAvaliados: number;
  enviadosComSucesso: number;
  ignoradosSemServicos: number;
  ignoradosInativos: number;
  pendenciasSemEmail: PendenciaEnvio[];
}

export function enviarRelatoriosDentistas(filtros: EnvioRelatorioFiltros): Promise<ResumoEnvioRelatorios> {
  return api.post<ResumoEnvioRelatorios>('/relatorios/send-dentist-reports', filtros);
}
