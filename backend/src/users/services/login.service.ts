import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { compare } from 'bcrypt';
import type { Redis } from 'ioredis';
import { randomUUID } from 'node:crypto';
import { Response } from '../../commons/response/response.js';
import { LoginResponse } from '../DTOs/login-response.dto.js';
import { UserResponse } from '../DTOs/user-response.dto.js';
import { LoginDto } from '../DTOs/login.dto.js';
import { ILoginService } from '../interfaces/login.service.interface.js';
import { USER_REPOSITORY_TOKEN } from '../interfaces/user.repository.interface.js';
import type { IUserRepository } from '../interfaces/user.repository.interface.js';
import { JwtPayload } from '../strategies/jwt.strategy.js';

const LOGIN_ATTEMPTS_PREFIX = 'auth:login:attempts:';
const LOGIN_LOCK_PREFIX = 'auth:login:lock:';

@Injectable()
export class LoginService implements ILoginService {
  private readonly maxAttempts: number;
  private readonly lockoutSeconds: number;

  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
    @Inject('REDIS_CLIENT')
    private readonly redis: Redis,
    private readonly configService: ConfigService,
  ) {
    this.maxAttempts = Number(
      this.configService.get<string>('LOGIN_MAX_ATTEMPTS', '5'),
    );
    this.lockoutSeconds = Number(
      this.configService.get<string>('LOGIN_LOCKOUT_TTL', '900'),
    );
  }

  async login(dto: LoginDto): Promise<Response<LoginResponse>> {
    const emailKey = dto.email.trim().toLowerCase();
    const lockKey = `${LOGIN_LOCK_PREFIX}${emailKey}`;
    const attemptsKey = `${LOGIN_ATTEMPTS_PREFIX}${emailKey}`;

    const remainingLockSeconds = await this.redis.ttl(lockKey);
    if (remainingLockSeconds > 0) {
      const remainingMinutes = Math.ceil(remainingLockSeconds / 60);
      throw new HttpException(
        {
          codigo: 'CONTA_BLOQUEADA_TEMPORARIAMENTE',
          mensagem: `Muitas tentativas inválidas. Tente novamente em ${remainingMinutes} minuto(s).`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const user = await this.userRepository.findByEmail(dto.email);
    if (!user || !(await compare(dto.senha, user.senhaHash))) {
      const attempts = await this.redis.incr(attemptsKey);
      if (attempts === 1) {
        await this.redis.expire(attemptsKey, this.lockoutSeconds);
      }

      if (attempts >= this.maxAttempts) {
        await this.redis.set(lockKey, '1', 'EX', this.lockoutSeconds);
        await this.redis.del(attemptsKey);
        throw new HttpException(
          {
            codigo: 'CONTA_BLOQUEADA_TEMPORARIAMENTE',
            mensagem:
              'Número máximo de tentativas excedido. Acesso bloqueado por 15 minutos.',
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      throw new UnauthorizedException({
        codigo: 'CREDENCIAIS_INVALIDAS',
        mensagem: 'E-mail ou senha inválidos',
      });
    }

    if (!user.ativo) {
      throw new ForbiddenException('Usuário sem acesso ao sistema');
    }

    await this.redis.del(attemptsKey);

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
