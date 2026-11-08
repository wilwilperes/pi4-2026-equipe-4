import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import {
  CreateProcedureData,
  IProcedureRepository,
  UpdateProcedureData,
} from '../interfaces/procedure.repository.interface.js';

@Injectable()
export class ProcedureRepository implements IProcedureRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.procedimento.findUnique({ where: { id } });
  }

  findAll() {
    return this.prisma.procedimento.findMany({ orderBy: { nome: 'asc' } });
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

  update(id: string, data: UpdateProcedureData) {
    return this.prisma.procedimento.update({
      where: { id },
      data,
    });
  }

  deactivate(id: string) {
    return this.prisma.procedimento.update({
      where: { id },
      data: { ativo: false },
    });
  }
}
