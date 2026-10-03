import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Response } from '../../commons/response/response.js';
import { UserResponse } from '../DTOs/user-response.dto.js';
import { IAuthService } from '../interfaces/auth.service.interface.js';
import { USER_REPOSITORY_TOKEN } from '../interfaces/user.repository.interface.js';
import type { IUserRepository } from '../interfaces/user.repository.interface.js';

@Injectable()
export class AuthService implements IAuthService {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
  ) {}

  async me(userId: string): Promise<Response<UserResponse>> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    return Response.Ok<UserResponse>(
      UserResponse.fromUser(user),
      'Usuário autenticado.',
    );
  }
}
