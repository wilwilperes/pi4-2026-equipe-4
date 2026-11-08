import type { Response } from '../../commons/response/response.js';
import type { CreateProcedureDto } from '../DTOs/create-procedure.dto.js';
import type { ProcedureResponse } from '../DTOs/procedure-response.dto.js';
import type { UpdateProcedureDto } from '../DTOs/update-procedure.dto.js';

export const PROCEDURE_SERVICE_TOKEN = Symbol('IProcedureService');

export interface IProcedureService {
  create(dto: CreateProcedureDto): Promise<Response<ProcedureResponse>>;
  getAll(): Promise<Response<ProcedureResponse[]>>;
  getById(id: string): Promise<Response<ProcedureResponse>>;
  update(id: string, dto: UpdateProcedureDto): Promise<Response<ProcedureResponse>>;
  delete(id: string): Promise<Response<{ id: string; ativo: boolean }>>;
}
