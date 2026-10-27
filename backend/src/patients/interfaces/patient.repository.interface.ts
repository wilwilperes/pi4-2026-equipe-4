import type { Paciente } from '@prisma/client';

export const PATIENT_REPOSITORY_TOKEN = Symbol('IPatientRepository');

export interface CreatePatientData {
  nome: string;
  cpf: string;
}

export interface UpdatePatientData {
  nome?: string;
  cpf?: string;
}

export interface IPatientRepository {
  /** Pacientes anonimizados não são considerados disponíveis para novos atendimentos. */
  findById(id: string): Promise<Paciente | null>;
  findAll(): Promise<Paciente[]>;
  create(data: CreatePatientData): Promise<Paciente>;
  update(id: string, data: UpdatePatientData): Promise<Paciente>;
  anonymize(id: string): Promise<Paciente>;
}
