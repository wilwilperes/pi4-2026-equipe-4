import { Injectable } from '@nestjs/common';
import { StatusPagamento, StatusRepasse } from '@prisma/client';
import type {
  AppointmentFilters,
  AppointmentWithRelations,
  CreateAppointmentData,
  IAppointmentRepository,
  RevertPayoutData,
  UpdateServicePaymentData,
} from '../interfaces/appointment.repository.interface.js';
import { PrismaService } from '../../prisma/services/prisma.service.js';

@Injectable()
export class AppointmentRepository implements IAppointmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  findMany(filters: AppointmentFilters): Promise<AppointmentWithRelations[]> {
    return this.prisma.servicoRealizado.findMany({
      where: {
        cancelado: { not: true },
        ...(filters.inicio || filters.fim
          ? { dataAtendimento: { ...(filters.inicio ? { gte: filters.inicio } : {}), ...(filters.fim ? { lte: filters.fim } : {}) } }
          : {}),
        ...(filters.profissionalId ? { profissionalId: filters.profissionalId } : {}),
        ...(filters.procedimentoId ? { procedimentoId: filters.procedimentoId } : {}),
        ...(filters.pacienteId ? { pacienteId: filters.pacienteId } : {}),
        ...(filters.statusRepasse ? { statusRepasse: filters.statusRepasse } : {}),
      },
      include: {
        profissional: { select: { id: true, nome: true } },
        procedimentoRef: { select: { id: true, nome: true } },
      },
      orderBy: { dataAtendimento: 'desc' },
    });
  }

  findPending(filters: Omit<AppointmentFilters, 'statusRepasse'>): Promise<AppointmentWithRelations[]> {
    return this.findMany({ ...filters, statusRepasse: StatusRepasse.PENDENTE });
  }

  findById(id: string): Promise<AppointmentWithRelations | null> {
    return this.prisma.servicoRealizado.findUnique({
      where: { id },
      include: {
        profissional: { select: { id: true, nome: true } },
        procedimentoRef: { select: { id: true, nome: true } },
      },
    });
  }

  cancel(id: string) {
    return this.prisma.servicoRealizado.update({
      where: { id },
      data: { cancelado: true },
    });
  }

  markAsPaid(id: string, dataRepasse: Date) {
    return this.prisma.servicoRealizado.update({
      where: { id },
      data: {
        statusRepasse: StatusRepasse.PAGO,
        dataRepasse,
      },
    });
  }

  revertPayout(id: string, data: RevertPayoutData) {
    return this.prisma.servicoRealizado.update({
      where: { id },
      data: {
        statusRepasse: StatusRepasse.ESTORNADO,
        repasseEstorno: {
          motivo: data.motivo,
          estornadoPorId: data.estornadoPorId,
          dataHora: data.dataHora,
        },
      },
    });
  }

  updatePayment(id: string, data: UpdateServicePaymentData) {
    return this.prisma.servicoRealizado.update({
      where: { id },
      data: {
        pagamento: {
          update: {
            valorPago: data.valorPago,
            forma: data.formaPagamento,
            status: data.statusPagamento,
            dataPagamento: data.dataPagamento,
          },
        },
        financeiroCalculado: {
          update: {
            valorProfissional: data.valorProfissional,
            valorClinica: data.valorClinica,
          },
        },
      },
    });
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
        cancelado: false,
        criadoEm: new Date(),
      },
    });
  }
}
