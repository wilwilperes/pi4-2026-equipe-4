import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import type {
  CreateProfessionalData,
  IProfessionalRepository,
  ProfessionalRepassRule,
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

  updateRepassRules(id: string, rules: ProfessionalRepassRule[]) {
    return this.prisma.profissional.update({
      where: { id },
      data: { contratos: { set: rules } },
    });
  }
}
