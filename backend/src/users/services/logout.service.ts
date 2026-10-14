import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Response } from '../../commons/response/response.js';
import type { JwtPayload } from '../strategies/jwt.strategy.js';
import {
  TOKEN_BLACKLIST_TOKEN,
  type ITokenBlacklist,
} from '../interfaces/token-blacklist.interface.js';
import type { ILogoutService } from '../interfaces/logout.service.interface.js';

@Injectable()
export class LogoutService implements ILogoutService {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(TOKEN_BLACKLIST_TOKEN)
    private readonly tokenBlacklist: ITokenBlacklist,
  ) {}

  async logout(token: string): Promise<Response<null>> {
    const payload = this.jwtService.decode(token) as JwtPayload | null;

    if (payload?.jti && payload.exp) {
      const ttlSeconds = payload.exp - Math.floor(Date.now() / 1000);
      await this.tokenBlacklist.revoke(payload.jti, ttlSeconds);
    }

    return Response.Ok<null>(null, 'Logout realizado com sucesso.');
  }
}
