import { Injectable } from '@nestjs/common';
import { StatusPagamento, StatusRepasse } from '@prisma/client';
import type { AppointmentFilters } from '../interfaces/appointment.repository.interface.js';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import {
  CreateAppointmentData,
  IAppointmentRepository,
} from '../interfaces/appointment.repository.interface.js';

@Injectable()
export class AppointmentRepository implements IAppointmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(filters: AppointmentFilters) {
    return this.prisma.servicoRealizado.findMany({
      where: {
        ...(filters.inicio || filters.fim
          ? { dataAtendimento: { ...(filters.inicio ? { gte: filters.inicio } : {}), ...(filters.fim ? { lte: filters.fim } : {}) } }
          : {}),
        ...(filters.profissionalId ? { profissionalId: filters.profissionalId } : {}),
        ...(filters.procedimentoId ? { procedimentoId: filters.procedimentoId } : {}),
        ...(filters.statusRepasse ? { statusRepasse: filters.statusRepasse } : {}),
      },
      include: {
        profissional: { select: { id: true, nome: true } },
        procedimentoRef: { select: { id: true, nome: true } },
      },
      orderBy: { dataAtendimento: 'desc' },
    });
  }

  findPending(filters: Omit<AppointmentFilters, 'statusRepasse'>) {
    return this.findMany({ ...filters, statusRepasse: StatusRepasse.PENDENTE });
  }

  create(data: CreateAppointmentData) {
    return this.prisma.servicoRealizado.create({
      data: {
        dataAtendimento: data.dataAtendimento,
        profissionalId: data.profissionalId,
        procedimentoId: data.procedimentoId,
        procedimentoSnapshot: {
          procedimentoId: data.procedimentoId,
          nome: data.procedimentoNome,
        },
        atendenteId: data.atendenteId,
        pacienteId: data.pacienteId,
        pacienteSnapshot: {
          nome: data.pacienteNome,
          cpf: data.pacienteCpf,
          tipo: data.pacienteTipo,
        },
        pagamento: {
          forma: data.formaPagamento,
          valorBruto: data.valorBruto,
          taxaDesconto: data.taxaDesconto,
          status: StatusPagamento.PENDENTE,
          parcelas: [],
        },
        regraAplicada: {
          usouInsumosClinica: data.usouInsumosClinica,
          porcentagemProfissional: data.percentualProfissional,
        },
        financeiroCalculado: {
          valorProfissional: data.valorProfissional,
          valorClinica: data.valorClinica,
        },
        statusRepasse: StatusRepasse.PENDENTE,
        criadoEm: new Date(),
      },
    });
  }
}
