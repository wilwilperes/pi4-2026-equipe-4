import type { Paciente } from '@prisma/client';

export const PATIENT_REPOSITORY_TOKEN = Symbol('IPatientRepository');

export interface CreatePatientData {
  nome: string;
  cpf: string;
}

export interface UpdatePatientData {
  nome?: string;
  cpf?: string;
  fotoUrl?: string | null;
}

export interface IPatientRepository {
  findById(id: string): Promise<Paciente | null>;
  findAll(): Promise<Paciente[]>;
  create(data: CreatePatientData): Promise<Paciente>;
  update(id: string, data: UpdatePatientData): Promise<Paciente>;
  updatePhoto(id: string, fotoUrl: string | null): Promise<Paciente>;
  anonymize(id: string): Promise<Paciente>;
}
