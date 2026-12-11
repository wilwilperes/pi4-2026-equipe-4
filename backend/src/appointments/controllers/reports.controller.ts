import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import { DailyClosingQueryDto } from '../DTOs/daily-closing-query.dto.js';
import { FinancialReportQueryDto } from '../DTOs/financial-report-query.dto.js';
import type { DailyClosingResult, FinancialReportResult } from '../interfaces/appointment.service.interface.js';
import { APPOINTMENT_SERVICE_TOKEN } from '../interfaces/appointment.service.interface.js';
import type { IAppointmentService } from '../interfaces/appointment.service.interface.js';

@ApiTags('Relatórios')
@ApiBearerAuth()
@Controller('relatorios')
export class ReportsController {
  constructor(
    @Inject(APPOINTMENT_SERVICE_TOKEN)
    private readonly appointmentService: IAppointmentService,
  ) {}

  @Get('get-financial-report')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiResponse({ status: 200, description: 'Relatório financeiro consolidado do período gerado com sucesso.' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA, PERIODO_INVALIDO ou ID_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getFinancialReport(
    @Query() query: FinancialReportQueryDto,
  ): Promise<Response<FinancialReportResult>> {
    return this.appointmentService.getFinancialReport(query);
  }

  @Get('get-daily-closing')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiResponse({ status: 200, description: 'Fechamento diário do dentista gerado com sucesso.' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA ou PROFISSIONAL_ID_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getDailyClosing(@Query() query: DailyClosingQueryDto): Promise<Response<DailyClosingResult>> {
    return this.appointmentService.getDailyClosing(query);
  }
}
