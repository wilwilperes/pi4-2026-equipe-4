import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import {
  CreateUserData,
  IUserRepository,
  UpdateUserData,
} from '../interfaces/user.repository.interface.js';

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.usuario.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.usuario.findUnique({ where: { id } });
  }

  findAll() {
    return this.prisma.usuario.findMany({
      orderBy: { criadoEm: 'desc' },
    });
  }

  create(data: CreateUserData) {
    return this.prisma.usuario.create({
      data: {
        nome: data.nome,
        email: data.email,
        senhaHash: data.senhaHash,
        salt: data.salt,
        funcoes: data.funcoes,
        criadoEm: new Date(),
      },
    });
  }

  update(id: string, data: UpdateUserData) {
    return this.prisma.usuario.update({
      where: { id },
      data: {
        ...(data.nome !== undefined ? { nome: data.nome } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(data.senhaHash !== undefined ? { senhaHash: data.senhaHash } : {}),
        ...(data.salt !== undefined ? { salt: data.salt } : {}),
        ...(data.funcoes !== undefined ? { funcoes: data.funcoes } : {}),
        ...(data.ativo !== undefined ? { ativo: data.ativo } : {}),
      },
    });
  }

  updateActive(id: string, ativo: boolean) {
    return this.prisma.usuario.update({ where: { id }, data: { ativo } });
  }

  updatePassword(id: string, senhaHash: string, salt: string) {
    return this.prisma.usuario.update({
      where: { id },
      data: { senhaHash, salt },
    });
  }
}
