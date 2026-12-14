import type { LogAuditoria } from '@prisma/client';

export const AUDIT_REPOSITORY_TOKEN = Symbol('IAuditRepository');

export type AuditResultado = 'SUCESSO' | 'FALHA';

export interface CreateAuditLogData {
  usuarioId?: string;
  usuarioNome?: string;
  email?: string;
  ip?: string;
  acao: string;
  resultado?: AuditResultado;
  registroTipo?: string;
  registroId?: string;
  detalhes?: string;
}

export interface FindAuditLogsParams {
  usuarioId?: string;
  busca?: string;
  inicio?: Date;
  fim?: Date;
  evento?: string;
  resultado?: AuditResultado;
  skip: number;
  take: number;
}

export type LogAuditoriaWithUsuario = LogAuditoria & {
  usuario?: {
    nome: string;
    email: string;
  } | null;
};

export interface PaginatedAuditLogsResult {
  registros: LogAuditoriaWithUsuario[];
  total: number;
}

export interface IAuditRepository {
  create(data: CreateAuditLogData): Promise<LogAuditoria>;
  findManyPaginated(params: FindAuditLogsParams): Promise<PaginatedAuditLogsResult>;
}
