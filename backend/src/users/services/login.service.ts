import {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcrypt';
import { randomUUID } from 'node:crypto';
import { Response } from '../../commons/response/response.js';
import { LoginResponse } from '../DTOs/login-response.dto.js';
import { UserResponse } from '../DTOs/user-response.dto.js';
import { LoginDto } from '../DTOs/login.dto.js';
import { ILoginService } from '../interfaces/login.service.interface.js';
import { USER_REPOSITORY_TOKEN } from '../interfaces/user.repository.interface.js';
import type { IUserRepository } from '../interfaces/user.repository.interface.js';
import { JwtPayload } from '../strategies/jwt.strategy.js';

@Injectable()
export class LoginService implements ILoginService {
  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto): Promise<Response<LoginResponse>> {
    const user = await this.userRepository.findByEmail(dto.email);
    if (!user || !(await compare(dto.senha, user.senhaHash))) {
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }
    if (!user.ativo) {
      throw new ForbiddenException('Usuário sem acesso ao sistema');
    }
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      funcoes: user.funcoes,
      jti: randomUUID(),
    };
    const token = await this.jwtService.signAsync(payload);
    return Response.Ok<LoginResponse>(
      { token, user: UserResponse.fromUser(user) },
      'Login realizado com sucesso.',
    );
  }
}
