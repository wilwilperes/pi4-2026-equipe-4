import type { Procedimento } from '@prisma/client';

export const PROCEDURE_REPOSITORY_TOKEN = Symbol('IProcedureRepository');

export interface CreateProcedureData {
  nome: string;
  descricao: string;
  valorBase: number;
}

export interface IProcedureRepository {
  findById(id: string): Promise<Procedimento | null>;
  findAll(): Promise<Procedimento[]>;
  create(data: CreateProcedureData): Promise<Procedimento>;
}
