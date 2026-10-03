import type { Profissional } from '@prisma/client';

export const PROFESSIONAL_REPOSITORY_TOKEN = Symbol('IProfessionalRepository');

export interface IProfessionalRepository {
  findById(id: string): Promise<Profissional | null>;
  findAll(): Promise<Profissional[]>;
}
