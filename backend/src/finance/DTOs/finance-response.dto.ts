import type { StatusRepasse } from '@prisma/client';
import type { AppointmentResponse } from '../../appointments/DTOs/appointment-response.dto.js';

export interface ServiceHistoryItem {
  id: string;
  dataAtendimento: string;
  professional: { id: string; nome: string };
  procedure: { id: string; nome: string };
  pacienteNome: string;
  valorLiquido: number;
  percentualAplicado: number;
  valorProfissional: number;
  valorClinica: number;
  statusRepasse: StatusRepasse;
  dataRepasse: string | null;
}

export interface ServiceListResult {
  total: number;
  servicos: ServiceHistoryItem[];
  mensagem?: string;
}

export interface ProfessionalServiceItem {
  id: string;
  dataAtendimento: string;
  procedure: { id: string; nome: string };
  valorProfissional: number;
  valorClinica: number;
  statusRepasse: StatusRepasse;
  dataRepasse: string | null;
}

export interface ProfessionalServicesResult {
  professional: { id: string; nome: string };
  total: number;
  servicos: ProfessionalServiceItem[];
  mensagem?: string;
}

export interface PendingTransferItem {
  id: string;
  dataAtendimento: string;
  professional: { id: string; nome: string };
  procedure: { id: string; nome: string };
  valorProfissional: number;
  statusRepasse: StatusRepasse;
}

export interface PendingTransfersResult {
  total: number;
  servicos: PendingTransferItem[];
  mensagem?: string;
}

export interface PayTransferResult {
  id: string;
  statusRepasse: StatusRepasse;
  dataRepasse: string;
}

export interface FinancialReportResult {
  periodo: { inicio: string; fim: string };
  quantidadeServicos: number;
  totalLiquido: number;
  totalClinica: number;
  totalProfissionais: number;
  totalRepassesPagos: number;
  totalRepassesPendentes: number;
  servicos: AppointmentResponse[];
  mensagem?: string;
}
