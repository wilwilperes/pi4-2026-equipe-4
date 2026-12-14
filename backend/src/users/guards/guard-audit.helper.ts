import type { IAuditService } from '../../audit/interfaces/audit.service.interface.js';
import { extractClientIp } from '../../commons/utils/request-ip.util.js';
import type { AuthenticatedRequest, AuthenticatedUser } from '../strategies/jwt.strategy.js';

/**
 * Records an ACESSO_NEGADO audit event when an authenticated user lacks required permissions.
 */
export async function registerAccessDenied(
  auditService: IAuditService | undefined,
  request: Partial<AuthenticatedRequest>,
  user: AuthenticatedUser,
  reason: string,
): Promise<void> {
  if (!auditService) return;

  const route = [request.method, request.originalUrl ?? request.url]
    .filter(Boolean)
    .join(' ');
  const detalhes = route ? `${reason} (${route})` : reason;

  await auditService.register({
    usuarioId: user.id,
    usuarioNome: user.nome,
    email: user.email,
    ip: extractClientIp(request),
    acao: 'ACESSO_NEGADO',
    resultado: 'FALHA',
    detalhes,
  });
}
