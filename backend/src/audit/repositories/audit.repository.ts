import { Injectable } from '@nestjs/common';
import type { LogAuditoria, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import type {
  CreateAuditLogData,
  FindAuditLogsParams,
  IAuditRepository,
  PaginatedAuditLogsResult,
} from '../interfaces/audit.repository.interface.js';

@Injectable()
export class AuditRepository implements IAuditRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateAuditLogData): Promise<LogAuditoria> {
    return this.prisma.logAuditoria.create({
      data: {
        ...(data.usuarioId ? { usuarioId: data.usuarioId } : {}),
        ...(data.usuarioNome !== undefined ? { usuarioNome: data.usuarioNome } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.ip !== undefined ? { ip: data.ip } : {}),
        acao: data.acao,
        resultado: data.resultado ?? 'SUCESSO',
        ...(data.registroTipo !== undefined ? { registroTipo: data.registroTipo } : {}),
        ...(data.registroId !== undefined ? { registroId: data.registroId } : {}),
        ...(data.detalhes !== undefined ? { detalhes: data.detalhes } : {}),
        criadoEm: new Date(),
      },
    });
  }

  async findManyPaginated(params: FindAuditLogsParams): Promise<PaginatedAuditLogsResult> {
    const where: Prisma.LogAuditoriaWhereInput = {};

    if (params.usuarioId) {
      where.usuarioId = params.usuarioId;
    }

    if (params.inicio || params.fim) {
      where.criadoEm = {
        ...(params.inicio ? { gte: params.inicio } : {}),
        ...(params.fim ? { lte: params.fim } : {}),
      };
    }

    if (params.evento && params.evento !== 'TODOS') {
      where.acao = params.evento;
    }

    if (params.resultado === 'FALHA') {
      where.resultado = 'FALHA';
    } else if (params.resultado === 'SUCESSO') {
      // Matches both explicit 'SUCESSO' and legacy BSON documents created prior to the field.
      where.resultado = { not: 'FALHA' };
    }

    const termo = params.busca?.trim();
    if (termo) {
      where.OR = [
        { usuarioNome: { contains: termo, mode: 'insensitive' } },
        { email: { contains: termo, mode: 'insensitive' } },
        { ip: { contains: termo, mode: 'insensitive' } },
        {
          usuario: {
            is: {
              OR: [
                { nome: { contains: termo, mode: 'insensitive' } },
                { email: { contains: termo, mode: 'insensitive' } },
              ],
            },
          },
        },
      ];
    }

    const [registros, total] = await Promise.all([
      this.prisma.logAuditoria.findMany({
        where,
        include: {
          usuario: {
            select: { nome: true, email: true },
          },
        },
        orderBy: { criadoEm: 'desc' },
        skip: params.skip,
        take: params.take,
      }),
      this.prisma.logAuditoria.count({ where }),
    ]);

    return { registros, total };
  }
}
