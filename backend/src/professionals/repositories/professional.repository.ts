import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import { deletePhysicalPhoto } from '../../commons/utils/upload.utils.js';
import type {
  CreateProfessionalData,
  IProfessionalRepository,
  ProfessionalRepassRule,
  UpdateProfessionalData,
} from '../interfaces/professional.repository.interface.js';

@Injectable()
export class ProfessionalRepository implements IProfessionalRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.profissional.findUnique({ where: { id } });
  }

  findByEmail(email: string) {
    return this.prisma.profissional.findUnique({ where: { email } });
  }

  findByCro(cro: string) {
    return this.prisma.profissional.findFirst({ where: { cro } });
  }

  findAll() {
    return this.prisma.profissional.findMany({ orderBy: { nome: 'asc' } });
  }

  findAllByActive(ativo: boolean) {
    return this.prisma.profissional.findMany({
      where: { ativo },
      orderBy: { nome: 'asc' },
    });
  }

  create(data: CreateProfessionalData) {
    return this.prisma.profissional.create({
      data: {
        nome: data.nome,
        email: data.email,
        cro: data.cro,
        especialidade: data.especialidade,
        ativo: true,
        anonimizado: false,
        criadoEm: new Date(),
        ...(data.dadosBancarios ? { dadosBancarios: data.dadosBancarios } : {}),
        contratos: data.contratos ?? [],
      },
    });
  }

  update(id: string, data: UpdateProfessionalData) {
    const updateData: Record<string, any> = {};

    if (data.nome !== undefined) {
      updateData.nome = data.nome;
    }
    if (data.email !== undefined) {
      updateData.email = data.email;
    }
    if (data.cro !== undefined) {
      updateData.cro = data.cro;
    }
    if (data.especialidade !== undefined) {
      updateData.especialidade = { set: data.especialidade };
    }
    if (data.dadosBancarios !== undefined) {
      updateData.dadosBancarios = data.dadosBancarios
        ? { set: data.dadosBancarios }
        : { unset: true };
    }
    if (data.contratos !== undefined) {
      updateData.contratos = { set: data.contratos };
    }
    if (data.fotoUrl !== undefined) {
      updateData.fotoUrl = data.fotoUrl;
    }

    return this.prisma.profissional.update({
      where: { id },
      data: updateData,
    });
  }

  updatePhoto(id: string, fotoUrl: string | null) {
    return this.prisma.profissional.update({
      where: { id },
      data: { fotoUrl },
    });
  }

  updateActive(id: string, ativo: boolean) {
    return this.prisma.profissional.update({
      where: { id },
      data: { ativo },
    });
  }

  updateRepassRules(id: string, rules: ProfessionalRepassRule[]) {
    return this.prisma.profissional.update({
      where: { id },
      data: { contratos: { set: rules } },
    });
  }

  async anonymize(id: string) {
    const prof = await this.prisma.profissional.findUnique({ where: { id } });
    if (prof?.fotoUrl) {
      deletePhysicalPhoto(prof.fotoUrl);
    }

    return this.prisma.profissional.update({
      where: { id },
      data: {
        nome: 'Profissional Anonimizado',
        email: `anonimizado-${id}@anonimizado.com`,
        cro: `ANONIMIZADO-${id}`,
        fotoUrl: null,
        anonimizado: true,
      },
    });
  }
}
