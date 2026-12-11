import type { Response } from '../../commons/response/response.js';
import type { CreateAppointmentDto } from '../DTOs/create-appointment.dto.js';
import type { AppointmentResponse, RepasseListItemResponse } from '../DTOs/appointment-response.dto.js';
import type { AppointmentHistoryQueryDto } from '../DTOs/appointment-history-query.dto.js';
import type { PatientAppointmentsQueryDto } from '../DTOs/patient-appointments-query.dto.js';
import type { RevertPayoutDto } from '../DTOs/revert-payout.dto.js';
import type { FinancialReportQueryDto } from '../DTOs/financial-report-query.dto.js';
import type { DailyClosingQueryDto } from '../DTOs/daily-closing-query.dto.js';
import type { RegisterServicePaymentDto } from '../DTOs/register-service-payment.dto.js';

export const APPOINTMENT_SERVICE_TOKEN = Symbol('IAppointmentService');

export interface AppointmentIdentifiers {
  profissionalId: string;
  procedimentoId: string;
  pacienteId: string;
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

export interface DailyClosingItem {
  id: string;
  procedimento: string;
  paciente: string;
  valorServico: number;
  valorRepasse: number;
  statusRepasse: string;
}

export interface DailyClosingResult {
  data: string;
  profissional: { id: string; nome: string | null };
  quantidadeAtendimentos: number;
  totalGerado: number;
  valorLiquidoRepasse: number;
  atendimentos: DailyClosingItem[];
  mensagem?: string;
}

export interface IAppointmentService {
  create(
    dto: CreateAppointmentDto,
    atendenteId: string,
    ids: AppointmentIdentifiers,
  ): Promise<Response<AppointmentResponse>>;
  getHistory(query: AppointmentHistoryQueryDto): Promise<Response<{ total: number; servicos: AppointmentResponse[]; mensagem?: string }>>;
  getPendingRepasse(query: AppointmentHistoryQueryDto): Promise<Response<{ total: number; repasses: RepasseListItemResponse[]; mensagem?: string }>>;
  findById(id: string): Promise<Response<AppointmentResponse>>;
  getHistoryByPatient(
    pacienteId: string,
    query: PatientAppointmentsQueryDto,
  ): Promise<Response<{ total: number; servicos: AppointmentResponse[]; mensagem?: string }>>;
  cancel(id: string): Promise<Response<{ id: string; cancelado: boolean }>>;
  payRepasse(id: string): Promise<Response<AppointmentResponse>>;
  revertRepasse(
    id: string,
    dto: RevertPayoutDto,
    userId: string,
  ): Promise<Response<AppointmentResponse>>;
  getFinancialReport(query: FinancialReportQueryDto): Promise<Response<FinancialReportResult>>;
  getDailyClosing(query: DailyClosingQueryDto): Promise<Response<DailyClosingResult>>;
  registerPayment(
    id: string,
    dto: RegisterServicePaymentDto,
  ): Promise<Response<AppointmentResponse>>;
}
