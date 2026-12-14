import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  AuditResultado,
  LogAuditoriaWithUsuario,
} from '../interfaces/audit.repository.interface.js';

export class AuditLogItemResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  usuario: string;

  @ApiProperty()
  email: string;

  @ApiProperty()
  dataHora: string;

  @ApiProperty()
  ip: string;

  @ApiProperty()
  evento: string;

  @ApiPropertyOptional()
  detalhe?: string;

  @ApiProperty({ enum: ['SUCESSO', 'FALHA'] })
  resultado: AuditResultado;

  static fromEntity(log: LogAuditoriaWithUsuario): AuditLogItemResponse {
    return {
      id: log.id,
      usuario: log.usuario?.nome ?? log.usuarioNome ?? 'Usuário não identificado',
      email: log.usuario?.email ?? log.email ?? '—',
      dataHora: log.criadoEm.toISOString(),
      ip: log.ip ?? '—',
      evento: log.acao,
      ...(log.detalhes ? { detalhe: log.detalhes } : {}),
      resultado: log.resultado === 'FALHA' ? 'FALHA' : 'SUCESSO',
    };
  }
}

export class AuditLogsPaginatedResponse {
  @ApiProperty({ type: [AuditLogItemResponse] })
  registros: AuditLogItemResponse[];

  @ApiProperty()
  total: number;

  @ApiProperty()
  pagina: number;

  @ApiProperty()
  tamanhoPagina: number;

  @ApiProperty()
  totalPaginas: number;
}
