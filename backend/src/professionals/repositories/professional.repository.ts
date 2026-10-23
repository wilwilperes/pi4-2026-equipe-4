import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import type { IProfessionalRepository, ProfessionalRepassRule } from '../interfaces/professional.repository.interface.js';

@Injectable()
export class ProfessionalRepository implements IProfessionalRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.profissional.findUnique({ where: { id } });
  }

  findAll() {
    return this.prisma.profissional.findMany({ orderBy: { nome: 'asc' } });
  }

  updateRepassRules(id: string, rules: ProfessionalRepassRule[]) {
    // Substitui somente a lista de regras do profissional. Serviços já registrados
    // preservam o percentual usado no campo regraAplicada.
    return this.prisma.profissional.update({
      where: { id },
      data: { contratos: { set: rules } },
    });
  }
}
