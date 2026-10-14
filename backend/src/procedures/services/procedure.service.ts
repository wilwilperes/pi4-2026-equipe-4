import { Inject, Injectable } from '@nestjs/common';
import { Response } from '../../commons/response/response.js';
import { CreateProcedureDto } from '../DTOs/create-procedure.dto.js';
import { ProcedureResponse } from '../DTOs/procedure-response.dto.js';
import type { IProcedureService } from '../interfaces/procedure.service.interface.js';
import {
  PROCEDURE_REPOSITORY_TOKEN,
  type IProcedureRepository,
} from '../interfaces/procedure.repository.interface.js';

@Injectable()
export class ProcedureService implements IProcedureService {
  constructor(
    @Inject(PROCEDURE_REPOSITORY_TOKEN)
    private readonly procedureRepository: IProcedureRepository,
  ) {}

  async create(dto: CreateProcedureDto): Promise<Response<ProcedureResponse>> {
    const procedimento = await this.procedureRepository.create({
      nome: dto.nome,
      descricao: dto.descricao,
      valorBase: dto.valorBase,
    });

    return Response.Created<ProcedureResponse>(
      ProcedureResponse.fromProcedure(procedimento),
      'Procedimento criado com sucesso.',
    );
  }

  async getAll(): Promise<Response<ProcedureResponse[]>> {
    const procedimentos = await this.procedureRepository.findAll();

    return Response.Ok<ProcedureResponse[]>(
      procedimentos.map((procedimento) =>
        ProcedureResponse.fromProcedure(procedimento),
      ),
      'Procedimentos listados com sucesso.',
    );
  }
}
