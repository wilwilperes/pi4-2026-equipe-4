import type { Response } from '../../commons/response/response.js';
import type { AuditLogsPaginatedResponse } from '../DTOs/audit-log-response.dto.js';
import type { GetAuditLogsQueryDto } from '../DTOs/get-audit-logs-query.dto.js';
import type { CreateAuditLogData } from './audit.repository.interface.js';

export const AUDIT_SERVICE_TOKEN = Symbol('IAuditService');

export interface IAuditService {
  register(data: CreateAuditLogData): Promise<void>;
  getLogs(query: GetAuditLogsQueryDto): Promise<Response<AuditLogsPaginatedResponse>>;
}
