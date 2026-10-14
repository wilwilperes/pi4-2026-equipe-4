import { Injectable } from '@nestjs/common';
import { StatusPagamento, StatusRepasse } from '@prisma/client';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import {
  CreateAppointmentData,
  IAppointmentRepository,
} from '../interfaces/appointment.repository.interface.js';

@Injectable()
export class AppointmentRepository implements IAppointmentRepository {
  constructor(private readonly prisma: PrismaService) {}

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
