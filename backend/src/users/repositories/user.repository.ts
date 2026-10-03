import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import {
  CreateUserData,
  IUserRepository,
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

  updateActive(id: string, ativo: boolean) {
    return this.prisma.usuario.update({ where: { id }, data: { ativo } });
  }
}
