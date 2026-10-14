import type { Response } from '../../commons/response/response.js';
import type { CreateProcedureDto } from '../DTOs/create-procedure.dto.js';
import type { ProcedureResponse } from '../DTOs/procedure-response.dto.js';

export const PROCEDURE_SERVICE_TOKEN = Symbol('IProcedureService');

export interface IProcedureService {
  create(dto: CreateProcedureDto): Promise<Response<ProcedureResponse>>;
  getAll(): Promise<Response<ProcedureResponse[]>>;
}
