import { Inject, Injectable, Optional } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  AUDIT_SERVICE_TOKEN,
  type IAuditService,
} from '../../audit/interfaces/audit.service.interface.js';
import { Response } from '../../commons/response/response.js';
import type { AuthenticatedUser, JwtPayload } from '../strategies/jwt.strategy.js';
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
    @Optional()
    @Inject(AUDIT_SERVICE_TOKEN)
    private readonly auditService?: IAuditService,
  ) {}

  async logout(
    token: string,
    user?: AuthenticatedUser,
    ip?: string,
  ): Promise<Response<null>> {
    const payload = this.jwtService.decode(token) as JwtPayload | null;

    if (payload?.jti && payload.exp) {
      const ttlSeconds = payload.exp - Math.floor(Date.now() / 1000);
      await this.tokenBlacklist.revoke(payload.jti, ttlSeconds);
    }

    await this.auditService?.register({
      usuarioId: user?.id ?? payload?.sub,
      usuarioNome: user?.nome,
      email: user?.email ?? payload?.email,
      ip,
      acao: 'LOGOUT',
      resultado: 'SUCESSO',
    });

    return Response.Ok<null>(null, 'Logout realizado com sucesso.');
  }
}
