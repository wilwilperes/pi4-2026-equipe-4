import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Funcao } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import type { AuthenticatedUser } from '../strategies/jwt.strategy.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@Injectable()
export class RolesGuard extends JwtAuthGuard {
  constructor(private readonly reflector: Reflector) {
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

    const user = context
      .switchToHttp()
      .getRequest<{ user: AuthenticatedUser }>().user;
    if (!exigidas.some((funcao) => user.funcoes.includes(funcao))) {
      throw new ForbiddenException('Acesso negado para a função informada.');
    }
    return true;
  }
}
