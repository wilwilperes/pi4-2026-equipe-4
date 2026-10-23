import type { Response } from '../../commons/response/response.js';
import type { ProfessionalResponse } from '../DTOs/professional-response.dto.js';
import type { SetRepassRuleDto } from '../DTOs/set-repass-rule.dto.js';

export const PROFESSIONAL_SERVICE_TOKEN = Symbol('IProfessionalService');

export interface IProfessionalService {
  getAll(): Promise<Response<ProfessionalResponse[]>>;
  setRepassRule(
    profissionalId: string,
    procedimentoId: string,
    dto: SetRepassRuleDto,
  ): Promise<Response<{ profissionalId: string; procedimentoId: string; percentualPadrao: number; percentualComInsumoClinica: number }>>;
}
