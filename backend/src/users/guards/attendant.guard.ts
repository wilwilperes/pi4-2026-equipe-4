import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Funcao } from '@prisma/client';
import { AuthenticatedUser } from '../strategies/jwt.strategy.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@Injectable()
export class AttendantGuard extends JwtAuthGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const authenticated = await super.canActivate(context);
    if (!authenticated) return false;
    const user = context
      .switchToHttp()
      .getRequest<{ user: AuthenticatedUser }>().user;
    if (!user.funcoes.includes(Funcao.ATENDENTE)) {
      throw new ForbiddenException();
    }
    return true;
  }
}
