import type { Response } from '../../commons/response/response.js';
import type { CreatePatientDto } from '../DTOs/create-patient.dto.js';
import type { UpdatePatientDto } from '../DTOs/update-patient.dto.js';
import type { PatientResponse } from '../DTOs/patient-response.dto.js';

export const PATIENT_SERVICE_TOKEN = Symbol('IPatientService');

export interface IPatientService {
  create(dto: CreatePatientDto): Promise<Response<PatientResponse>>;
  getAll(): Promise<Response<PatientResponse[]>>;
  getById(id: string): Promise<Response<PatientResponse>>;
  update(id: string, dto: UpdatePatientDto): Promise<Response<PatientResponse>>;
  delete(id: string): Promise<Response<null>>;
}
