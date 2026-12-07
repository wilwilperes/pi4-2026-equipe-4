import { Injectable } from '@nestjs/common';
import type {
  LogAuditoria,
  Paciente,
  Profissional,
  SolicitacaoLgpd,
  StatusSolicitacaoLgpd,
  TipoTitularLgpd,
} from '@prisma/client';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import type {
  CreateLogAuditoriaData,
  CreateSolicitacaoData,
  ILgpdRepository,
  TitularComServicos,
} from '../interfaces/lgpd.repository.interface.js';

@Injectable()
export class LgpdRepository implements ILgpdRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findPacienteWithServicosCount(id: string): Promise<TitularComServicos | null> {
    const titular = await this.prisma.paciente.findFirst({ where: { id } });
    if (!titular) return null;
    const servicosCount = await this.prisma.servicoRealizado.count({
      where: { pacienteId: id },
    });
    return { titular, servicosCount };
  }

  async findProfissionalWithServicosCount(id: string): Promise<TitularComServicos | null> {
    const titular = await this.prisma.profissional.findFirst({ where: { id } });
    if (!titular) return null;
    const servicosCount = await this.prisma.servicoRealizado.count({
      where: { profissionalId: id },
    });
    return { titular, servicosCount };
  }

  async findUsuarioWithServicosCount(id: string): Promise<TitularComServicos | null> {
    const titular = await this.prisma.usuario.findFirst({ where: { id } });
    if (!titular) return null;
    const servicosCount = await this.prisma.servicoRealizado.count({
      where: { atendenteId: id },
    });
    return { titular, servicosCount };
  }

  createSolicitacao(data: CreateSolicitacaoData): Promise<SolicitacaoLgpd> {
    return this.prisma.solicitacaoLgpd.create({
      data: {
        tipoTitular: data.tipoTitular,
        tipo: data.tipo,
        status: 'PENDENTE',
        ...(data.pacienteId ? { pacienteId: data.pacienteId } : {}),
        ...(data.profissionalId ? { profissionalId: data.profissionalId } : {}),
        ...(data.usuarioId ? { usuarioId: data.usuarioId } : {}),
        criadoEm: new Date(),
      },
    });
  }

  findSolicitacaoById(id: string): Promise<SolicitacaoLgpd | null> {
    return this.prisma.solicitacaoLgpd.findUnique({ where: { id } });
  }

  findAllSolicitacoes(filtroStatus?: StatusSolicitacaoLgpd): Promise<SolicitacaoLgpd[]> {
    return this.prisma.solicitacaoLgpd.findMany({
      where: filtroStatus ? { status: filtroStatus } : undefined,
      orderBy: { criadoEm: 'desc' },
    });
  }

  updateSolicitacaoStatus(
    id: string,
    status: StatusSolicitacaoLgpd,
    resultado?: string,
  ): Promise<SolicitacaoLgpd> {
    return this.prisma.solicitacaoLgpd.update({
      where: { id },
      data: {
        status,
        concluidoEm: new Date(),
        ...(resultado !== undefined ? { resultado } : {}),
      },
    });
  }

  async anonymizePacienteSnapshots(pacienteId: string): Promise<void> {
    const servicos = await this.prisma.servicoRealizado.findMany({
      where: { pacienteId },
    });

    for (const servico of servicos) {
      await this.prisma.servicoRealizado.update({
        where: { id: servico.id },
        data: {
          pacienteSnapshot: {
            nome: 'Paciente Anonimizado',
            cpf: `ANONIMIZADO-${pacienteId}`,
            tipo: servico.pacienteSnapshot.tipo,
          },
        },
      });
    }
  }

  async deletePaciente(id: string): Promise<void> {
    await this.prisma.paciente.delete({ where: { id } });
  }

  async deleteProfissional(id: string): Promise<void> {
    await this.prisma.profissional.delete({ where: { id } });
  }

  async deleteUsuario(id: string): Promise<void> {
    await this.prisma.usuario.delete({ where: { id } });
  }

  createLogAuditoria(data: CreateLogAuditoriaData): Promise<LogAuditoria> {
    return this.prisma.logAuditoria.create({
      data: {
        usuarioId: data.usuarioId,
        acao: data.acao,
        registroTipo: data.registroTipo,
        registroId: data.registroId,
        detalhes: data.detalhes,
        criadoEm: new Date(),
      },
    });
  }
}
