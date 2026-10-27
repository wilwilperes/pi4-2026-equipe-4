import type { Response } from '../../commons/response/response.js';
import type { CreateAppointmentDto } from '../DTOs/create-appointment.dto.js';
import type { AppointmentResponse } from '../DTOs/appointment-response.dto.js';
import type { AppointmentHistoryQueryDto } from '../DTOs/appointment-history-query.dto.js';

export const APPOINTMENT_SERVICE_TOKEN = Symbol('IAppointmentService');

export interface AppointmentIdentifiers {
  profissionalId: string;
  procedimentoId: string;
  pacienteId: string;
}

export interface IAppointmentService {
  create(
    dto: CreateAppointmentDto,
    atendenteId: string,
    ids: AppointmentIdentifiers,
  ): Promise<Response<AppointmentResponse>>;
  getHistory(query: AppointmentHistoryQueryDto): Promise<Response<{ total: number; servicos: AppointmentResponse[]; mensagem?: string }>>;
  getPendingRepasse(query: AppointmentHistoryQueryDto): Promise<Response<{ total: number; servicos: AppointmentResponse[]; mensagem?: string }>>;
}
