import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import {
  CreateProcedureData,
  IProcedureRepository,
} from '../interfaces/procedure.repository.interface.js';

@Injectable()
export class ProcedureRepository implements IProcedureRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.procedimento.findUnique({ where: { id } });
  }

  create(data: CreateProcedureData) {
    return this.prisma.procedimento.create({
      data: {
        nome: data.nome,
        descricao: data.descricao,
        valorBase: data.valorBase,
      },
    });
  }
}
