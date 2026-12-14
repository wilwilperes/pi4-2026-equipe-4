import {
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  Optional,
} from '@nestjs/common';
import { Funcao } from '@prisma/client';
import {
  AUDIT_SERVICE_TOKEN,
  type IAuditService,
} from '../../audit/interfaces/audit.service.interface.js';
import type { AuthenticatedRequest } from '../strategies/jwt.strategy.js';
import { registerAccessDenied } from './guard-audit.helper.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@Injectable()
export class AttendantGuard extends JwtAuthGuard {
  constructor(
    @Optional()
    @Inject(AUDIT_SERVICE_TOKEN)
    private readonly auditService?: IAuditService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const authenticated = await super.canActivate(context);
    if (!authenticated) return false;
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user.funcoes.includes(Funcao.ATENDENTE)) {
      await registerAccessDenied(
        this.auditService,
        request,
        user,
        'acesso restrito a atendentes',
      );
      throw new ForbiddenException();
    }
    return true;
  }
}
