import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { genSalt, hash } from 'bcrypt';
import { Response } from '../../commons/response/response.js';
import { deletePhysicalPhoto } from '../../commons/utils/upload.utils.js';
import type { UploadedFileDto } from '../../commons/utils/uploaded-file.dto.js';
import { CreateUserDto } from '../DTOs/create-user.dto.js';
import { UpdateUserDto } from '../DTOs/update-user.dto.js';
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

  async getAllUsers(): Promise<Response<UserResponse[]>> {
    const users = await this.userRepository.findAll();
    const data = users.map((u) => UserResponse.fromUser(u));
    return Response.Ok<UserResponse[]>(data, 'Usuários listados com sucesso.');
  }

  async updateUser(
    id: string,
    dto: UpdateUserDto,
  ): Promise<Response<UserResponse>> {
    const user = await this.userRepository.findById(id);
    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    if (dto.email && dto.email.trim() !== user.email) {
      const existing = await this.userRepository.findByEmail(dto.email.trim());
      if (existing && existing.id !== id) {
        throw new ConflictException('E-mail já associado a outro usuário.');
      }
    }

    let senhaHash: string | undefined;
    let salt: string | undefined;
    if (dto.senha) {
      salt = await genSalt();
      senhaHash = await hash(dto.senha, salt);
    }

    const updatedUser = await this.userRepository.update(id, {
      ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
      ...(dto.email !== undefined ? { email: dto.email.trim() } : {}),
      ...(dto.funcoes !== undefined ? { funcoes: dto.funcoes } : {}),
      ...(dto.ativo !== undefined ? { ativo: dto.ativo } : {}),
      ...(senhaHash !== undefined ? { senhaHash, salt } : {}),
    });

    return Response.Ok<UserResponse>(
      UserResponse.fromUser(updatedUser),
      'Usuário atualizado com sucesso.',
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

  async updatePhoto(
    id: string,
    file?: UploadedFileDto,
  ): Promise<Response<UserResponse>> {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo de imagem enviado.');
    }

    const existingUser = await this.userRepository.findById(id);
    if (!existingUser) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    if (existingUser.fotoUrl) {
      deletePhysicalPhoto(existingUser.fotoUrl);
    }

    const relativeUrl = `/uploads/${file.filename}`;
    const updated = await this.userRepository.updatePhoto(id, relativeUrl);

    return Response.Ok<UserResponse>(
      UserResponse.fromUser(updated),
      'Foto do usuário atualizada com sucesso.',
    );
  }

  async deletePhoto(id: string): Promise<Response<UserResponse>> {
    const existingUser = await this.userRepository.findById(id);
    if (!existingUser) {
      throw new NotFoundException('Usuário não encontrado.');
    }

    if (existingUser.fotoUrl) {
      deletePhysicalPhoto(existingUser.fotoUrl);
    }

    const updated = await this.userRepository.updatePhoto(id, null);

    return Response.Ok<UserResponse>(
      UserResponse.fromUser(updated),
      'Foto do usuário removida com sucesso.',
    );
  }
}
