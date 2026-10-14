import type { Paciente } from '@prisma/client';

export const PATIENT_REPOSITORY_TOKEN = Symbol('IPatientRepository');

export interface IPatientRepository {
  findById(id: string): Promise<Paciente | null>;
}
