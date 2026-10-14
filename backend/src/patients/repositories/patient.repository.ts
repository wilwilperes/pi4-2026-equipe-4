import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import type { IPatientRepository } from '../interfaces/patient.repository.interface.js';

@Injectable()
export class PatientRepository implements IPatientRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.paciente.findUnique({ where: { id } });
  }
}
