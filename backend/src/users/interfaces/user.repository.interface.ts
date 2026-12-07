import { Funcao, Usuario } from '@prisma/client';

export const USER_REPOSITORY_TOKEN = Symbol('IUserRepository');

export interface CreateUserData {
  nome: string;
  email: string;
  senhaHash: string;
  salt: string;
  funcoes: Funcao[];
}

export interface UpdateUserData {
  nome?: string;
  email?: string;
  senhaHash?: string;
  salt?: string;
  funcoes?: Funcao[];
  ativo?: boolean;
  fotoUrl?: string | null;
}

export interface IUserRepository {
  findByEmail(email: string): Promise<Usuario | null>;
  findById(id: string): Promise<Usuario | null>;
  findAll(): Promise<Usuario[]>;
  create(data: CreateUserData): Promise<Usuario>;
  update(id: string, data: UpdateUserData): Promise<Usuario>;
  updatePhoto(id: string, fotoUrl: string | null): Promise<Usuario>;
  updateActive(id: string, ativo: boolean): Promise<Usuario>;
  updatePassword(
    id: string,
    senhaHash: string,
    salt: string,
  ): Promise<Usuario>;
  anonymize(id: string): Promise<Usuario>;
}
