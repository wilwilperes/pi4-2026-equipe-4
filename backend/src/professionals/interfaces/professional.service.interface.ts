import type { Response } from '../../commons/response/response.js';
import type { ProfessionalResponse } from '../DTOs/professional-response.dto.js';

export const PROFESSIONAL_SERVICE_TOKEN = Symbol('IProfessionalService');

export interface IProfessionalService {
  getAll(): Promise<Response<ProfessionalResponse[]>>;
}
