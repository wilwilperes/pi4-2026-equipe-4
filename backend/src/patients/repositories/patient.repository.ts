import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import { deletePhysicalPhoto } from '../../commons/utils/upload.utils.js';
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
        ...(data.fotoUrl !== undefined ? { fotoUrl: data.fotoUrl } : {}),
      },
    });
  }

  updatePhoto(id: string, fotoUrl: string | null) {
    return this.prisma.paciente.update({
      where: { id },
      data: { fotoUrl },
    });
  }

  async anonymize(id: string) {
    const paciente = await this.prisma.paciente.findUnique({ where: { id } });
    if (paciente?.fotoUrl) {
      deletePhysicalPhoto(paciente.fotoUrl);
    }

    return this.prisma.paciente.update({
      where: { id },
      data: {
        nome: 'Paciente anonimizado',
        cpf: `ANONIMIZADO-${id}`,
        fotoUrl: null,
        anonimizado: true,
      },
    });
  }
}
