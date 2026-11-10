import type { Profissional } from '@prisma/client';

export interface ProfessionalRepassRule {
  procedimentoId: string;
  porcentagemPadrao: number;
  porcentagemComInsumoClinica: number;
}

export interface CreateProfessionalData {
  nome: string;
  email: string;
  cro: string;
  especialidade: string[];
  dadosBancarios?: {
    banco?: string;
    agencia?: string;
    conta?: string;
    pix?: string;
  };
  contratos?: ProfessionalRepassRule[];
}

export const PROFESSIONAL_REPOSITORY_TOKEN = Symbol('IProfessionalRepository');

export interface IProfessionalRepository {
  findById(id: string): Promise<Profissional | null>;
  findByEmail(email: string): Promise<Profissional | null>;
  findByCro(cro: string): Promise<Profissional | null>;
  findAll(): Promise<Profissional[]>;
  create(data: CreateProfessionalData): Promise<Profissional>;
  updateRepassRules(id: string, rules: ProfessionalRepassRule[]): Promise<Profissional>;
}
