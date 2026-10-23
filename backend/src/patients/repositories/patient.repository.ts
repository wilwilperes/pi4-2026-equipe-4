import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import type {
  CreatePatientData,
  IPatientRepository,
  UpdatePatientData,
} from '../interfaces/patient.repository.interface.js';

@Injectable()
export class PatientRepository implements IPatientRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.paciente.findFirst({
      where: { id, anonimizado: false },
    });
  }

  findAll() {
    return this.prisma.paciente.findMany({
      where: { anonimizado: false },
      orderBy: { nome: 'asc' },
    });
  }

  create(data: CreatePatientData) {
    return this.prisma.paciente.create({
      data: {
        nome: data.nome,
        cpf: data.cpf.replace(/\D/g, ''),
        anonimizado: false,
        criadoEm: new Date(),
      },
    });
  }

  update(id: string, data: UpdatePatientData) {
    return this.prisma.paciente.update({
      where: { id },
      data: {
        ...(data.nome !== undefined ? { nome: data.nome } : {}),
        ...(data.cpf !== undefined ? { cpf: data.cpf.replace(/\D/g, '') } : {}),
      },
    });
  }

  anonymize(id: string) {
    return this.prisma.paciente.update({
      where: { id },
      data: {
        nome: 'Paciente anonimizado',
        cpf: `ANONIMIZADO-${id}`,
        anonimizado: true,
      },
    });
  }
}
