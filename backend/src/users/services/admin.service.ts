import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { genSalt, hash } from 'bcrypt';
import { Response } from '../../commons/response/response.js';
import { CreateUserDto } from '../DTOs/create-user.dto.js';
import { UserResponse } from '../DTOs/user-response.dto.js';
import { IAdminService } from '../interfaces/admin.service.interface.js';
import { USER_REPOSITORY_TOKEN } from '../interfaces/user.repository.interface.js';
import type { IUserRepository } from '../interfaces/user.repository.interface.js';

@Injectable()
export class AdminService implements IAdminService {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
  ) {}

  async createUser(dto: CreateUserDto): Promise<Response<UserResponse>> {
    const existente = await this.userRepository.findByEmail(dto.email);
    if (existente) {
      throw new ConflictException('E-mail já associado a outro usuário.');
    }

    const salt = await genSalt();
    const senhaHash = await hash(dto.senha, salt);

    const user = await this.userRepository.create({
      nome: dto.nome,
      email: dto.email,
      senhaHash,
      salt,
      funcoes: dto.funcoes,
    });

    return Response.Created<UserResponse>(
      UserResponse.fromUser(user),
      'Usuário criado com sucesso.',
    );
  }

  async deactivateUser(id: string): Promise<Response<UserResponse>> {
    const existente = await this.userRepository.findById(id);
    if (!existente) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    const user = await this.userRepository.updateActive(id, false);
    return Response.Ok<UserResponse>(
      UserResponse.fromUser(user),
      'Usuário desativado com sucesso.',
    );
  }

  async reactivateUser(id: string): Promise<Response<UserResponse>> {
    const existente = await this.userRepository.findById(id);
    if (!existente) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    const user = await this.userRepository.updateActive(id, true);
    return Response.Ok<UserResponse>(
      UserResponse.fromUser(user),
      'Usuário reativado com sucesso.',
    );
  }
}
