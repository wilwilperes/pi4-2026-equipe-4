import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import type { IProfessionalRepository } from '../interfaces/professional.repository.interface.js';

@Injectable()
export class ProfessionalRepository implements IProfessionalRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.profissional.findUnique({ where: { id } });
  }

  findAll() {
    return this.prisma.profissional.findMany({ orderBy: { nome: 'asc' } });
  }
}
