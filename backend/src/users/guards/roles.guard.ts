import {
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Funcao } from '@prisma/client';
import {
  AUDIT_SERVICE_TOKEN,
  type IAuditService,
} from '../../audit/interfaces/audit.service.interface.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import type { AuthenticatedRequest } from '../strategies/jwt.strategy.js';
import { registerAccessDenied } from './guard-audit.helper.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@Injectable()
export class RolesGuard extends JwtAuthGuard {
  constructor(
    private readonly reflector: Reflector,
    @Optional()
    @Inject(AUDIT_SERVICE_TOKEN)
    private readonly auditService?: IAuditService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const authenticated = await super.canActivate(context);
    if (!authenticated) return false;

    const exigidas = this.reflector.getAllAndOverride<Funcao[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!exigidas?.length) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!exigidas.some((funcao) => user.funcoes.includes(funcao))) {
      await registerAccessDenied(
        this.auditService,
        request,
        user,
        'permissão insuficiente',
      );
      throw new ForbiddenException('Acesso negado para a função informada.');
    }
    return true;
  }
}
