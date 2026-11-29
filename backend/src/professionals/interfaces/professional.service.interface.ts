import type { Response } from '../../commons/response/response.js';
import type { UploadedFileDto } from '../../commons/utils/uploaded-file.dto.js';
import type { CreateProfessionalDto } from '../DTOs/create-professional.dto.js';
import type { ProfessionalResponse } from '../DTOs/professional-response.dto.js';
import type { SetRepassRuleDto } from '../DTOs/set-repass-rule.dto.js';
import type { UpdateProfessionalDto } from '../DTOs/update-professional.dto.js';

export const PROFESSIONAL_SERVICE_TOKEN = Symbol('IProfessionalService');

export interface RepassRuleResponse {
  profissionalId: string;
  procedimentoId: string;
  procedimentoNome?: string;
  valorBase?: number;
  procedimentoAtivo?: boolean;
  percentualPadrao: number;
  percentualComInsumoClinica: number;
  porcentagemPadrao: number;
  porcentagemComInsumoClinica: number;
}

export interface IProfessionalService {
  create(dto: CreateProfessionalDto): Promise<Response<ProfessionalResponse>>;
  getAll(): Promise<Response<ProfessionalResponse[]>>;
  getAllActive(): Promise<Response<ProfessionalResponse[]>>;
  getAllInactive(): Promise<Response<ProfessionalResponse[]>>;
  getById(id: string): Promise<Response<ProfessionalResponse>>;
  update(id: string, dto: UpdateProfessionalDto): Promise<Response<ProfessionalResponse>>;
  updatePhoto(id: string, file?: UploadedFileDto): Promise<Response<ProfessionalResponse>>;
  deletePhoto(id: string): Promise<Response<ProfessionalResponse>>;
  deactivate(id: string): Promise<Response<{ id: string; ativo: boolean }>>;
  activate(id: string): Promise<Response<{ id: string; ativo: boolean }>>;
  getRepassRules(profissionalId: string): Promise<Response<RepassRuleResponse[]>>;
  setRepassRule(
    profissionalId: string,
    procedimentoId: string,
    dto: SetRepassRuleDto,
  ): Promise<Response<RepassRuleResponse>>;
  removeRepassRule(
    profissionalId: string,
    procedimentoId: string,
  ): Promise<Response<{ profissionalId: string; procedimentoId: string; removido: boolean }>>;
}
