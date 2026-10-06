import type { Response } from '../../commons/response/response.js';
import type { CreateAppointmentDto } from '../DTOs/create-appointment.dto.js';
import type { AppointmentResponse } from '../DTOs/appointment-response.dto.js';

export const APPOINTMENT_SERVICE_TOKEN = Symbol('IAppointmentService');

export interface IAppointmentService {
  create(
    dto: CreateAppointmentDto,
    atendenteId: string,
  ): Promise<Response<AppointmentResponse>>;
}
