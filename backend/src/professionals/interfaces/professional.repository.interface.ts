import type { Profissional } from '@prisma/client';

export interface ProfessionalRepassRule {
  procedimentoId: string;
  porcentagemPadrao: number;
  porcentagemComInsumoClinica: number;
}

export const PROFESSIONAL_REPOSITORY_TOKEN = Symbol('IProfessionalRepository');

export interface IProfessionalRepository {
  findById(id: string): Promise<Profissional | null>;
  findAll(): Promise<Profissional[]>;
  updateRepassRules(id: string, rules: ProfessionalRepassRule[]): Promise<Profissional>;
}
