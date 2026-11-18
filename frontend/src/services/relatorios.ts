import { api } from './api';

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
