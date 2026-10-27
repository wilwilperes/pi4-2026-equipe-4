import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Response } from '../../commons/response/response.js';
import { CreateProcedureDto } from '../DTOs/create-procedure.dto.js';
import { ProcedureResponse } from '../DTOs/procedure-response.dto.js';
import { UpdateProcedureDto } from '../DTOs/update-procedure.dto.js';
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

  async getById(id: string): Promise<Response<ProcedureResponse>> {
    const procedure = await this.procedureRepository.findById(id);
    if (!procedure) {
      throw new NotFoundException({
        codigo: 'PROCEDIMENTO_NAO_ENCONTRADO',
        mensagem: 'Procedimento não encontrado.',
      });
    }

    return Response.Ok<ProcedureResponse>(
      ProcedureResponse.fromProcedure(procedure),
      'Procedimento encontrado com sucesso.',
    );
  }

  async update(
    id: string,
    dto: UpdateProcedureDto,
  ): Promise<Response<ProcedureResponse>> {
    if (
      dto.nome === undefined &&
      dto.descricao === undefined &&
      dto.valorBase === undefined &&
      dto.ativo === undefined
    ) {
      throw new BadRequestException({
        codigo: 'DADOS_INVALIDOS',
        mensagem: 'Informe ao menos um campo para atualizar o procedimento.',
      });
    }

    const existing = await this.procedureRepository.findById(id);
    if (!existing) {
      throw new NotFoundException({
        codigo: 'PROCEDIMENTO_NAO_ENCONTRADO',
        mensagem: 'Procedimento não encontrado.',
      });
    }

    const updated = await this.procedureRepository.update(id, {
      ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
      ...(dto.descricao !== undefined ? { descricao: dto.descricao.trim() } : {}),
      ...(dto.valorBase !== undefined ? { valorBase: dto.valorBase } : {}),
      ...(dto.ativo !== undefined ? { ativo: dto.ativo } : {}),
    });

    return Response.Ok<ProcedureResponse>(
      ProcedureResponse.fromProcedure(updated),
      'Procedimento atualizado com sucesso.',
    );
  }

  async delete(id: string): Promise<Response<{ id: string; ativo: boolean }>> {
    const existing = await this.procedureRepository.findById(id);
    if (!existing) {
      throw new NotFoundException({
        codigo: 'PROCEDIMENTO_NAO_ENCONTRADO',
        mensagem: 'Procedimento não encontrado.',
      });
    }

    if (!existing.ativo) {
      throw new UnprocessableEntityException({
        codigo: 'PROCEDIMENTO_JA_DESATIVADO',
        mensagem: 'O procedimento já se encontra desativado.',
      });
    }

    await this.procedureRepository.deactivate(id);

    return Response.Ok(
      { id, ativo: false },
      'Procedimento desativado com sucesso.',
    );
  }
}
