import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Funcao } from '@prisma/client';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { USER_REPOSITORY_TOKEN } from '../interfaces/user.repository.interface.js';
import type { IUserRepository } from '../interfaces/user.repository.interface.js';
import {
  TOKEN_BLACKLIST_TOKEN,
  type ITokenBlacklist,
} from '../interfaces/token-blacklist.interface.js';

export interface JwtPayload {
  sub: string;
  email: string;
  funcoes: Funcao[];
  jti?: string;
  exp?: number;
}

export interface AuthenticatedUser {
  id: string;
  nome: string;
  email: string;
  funcoes: Funcao[];
  ativo: boolean;
}

export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    configService: ConfigService,
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
    @Inject(TOKEN_BLACKLIST_TOKEN)
    private readonly tokenBlacklist: ITokenBlacklist,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('JWT_SECRET'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (payload.jti && (await this.tokenBlacklist.isRevoked(payload.jti))) {
      throw new UnauthorizedException();
    }

    const user = await this.userRepository.findById(payload.sub);
    if (!user || !user.ativo) {
      throw new UnauthorizedException();
    }
    return {
      id: user.id,
      nome: user.nome,
      email: user.email,
      funcoes: user.funcoes,
      ativo: user.ativo,
    };
  }
}
