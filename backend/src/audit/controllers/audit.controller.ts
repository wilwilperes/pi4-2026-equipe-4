import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import type { AuditLogsPaginatedResponse } from '../DTOs/audit-log-response.dto.js';
import { GetAuditLogsQueryDto } from '../DTOs/get-audit-logs-query.dto.js';
import {
  AUDIT_SERVICE_TOKEN,
  type IAuditService,
} from '../interfaces/audit.service.interface.js';

@ApiTags('Auditoria')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Funcao.ADMIN)
@Controller('auditoria')
export class AuditController {
  constructor(
    @Inject(AUDIT_SERVICE_TOKEN)
    private readonly auditService: IAuditService,
  ) {}

  @Get('getall-logs')
  @ApiResponse({ status: 200, description: 'Logs de auditoria retornados com sucesso.' })
  @ApiResponse({ status: 400, description: 'Parâmetros de filtro inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getAllLogs(
    @Query() query: GetAuditLogsQueryDto,
  ): Promise<Response<AuditLogsPaginatedResponse>> {
    return this.auditService.getLogs(query);
  }
}
