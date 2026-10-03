import { Funcao, Usuario } from '@prisma/client';

export const USER_REPOSITORY_TOKEN = Symbol('IUserRepository');

export interface CreateUserData {
  nome: string;
  email: string;
  senhaHash: string;
  salt: string;
  funcoes: Funcao[];
}

export interface IUserRepository {
  findByEmail(email: string): Promise<Usuario | null>;
  findById(id: string): Promise<Usuario | null>;
  create(data: CreateUserData): Promise<Usuario>;
  updateActive(id: string, ativo: boolean): Promise<Usuario>;
}
