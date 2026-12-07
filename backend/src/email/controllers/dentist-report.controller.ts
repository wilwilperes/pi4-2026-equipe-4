import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import type { AuthenticatedRequest } from '../../users/strategies/jwt.strategy.js';
import {
  SendDentistReportsDto,
  type DentistEmailPendencyItem,
  type DentistReportSummaryResult,
} from '../DTOs/send-dentist-reports.dto.js';
import {
  DENTIST_REPORT_SERVICE_TOKEN,
  type IDentistReportService,
} from '../interfaces/dentist-report.interface.js';

@ApiTags('Relatórios')
@ApiBearerAuth()
@Controller('relatorios')
@UseGuards(JwtAuthGuard, RolesGuard)
export class DentistReportController {
  constructor(
    @Inject(DENTIST_REPORT_SERVICE_TOKEN)
    private readonly dentistReportService: IDentistReportService,
  ) {}

  @Post('send-dentist-reports')
  @Roles(Funcao.ADMIN)
  @ApiResponse({
    status: 201,
    description: 'Relatórios processados. O retorno resume quantos foram enviados, ignorados e pendências detectadas.',
  })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA ou PERIODO_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente ADMIN pode disparar relatórios.' })
  async sendDentistReports(
    @Body() dto: SendDentistReportsDto,
    @Request() request: AuthenticatedRequest,
  ): Promise<Response<DentistReportSummaryResult>> {
    return this.dentistReportService.sendManualReports(dto, request.user.id);
  }

  @Get('dentist-report-pendencies')
  @Roles(Funcao.ADMIN)
  @ApiResponse({
    status: 200,
    description:
      'Lista os dentistas ativos sem e-mail cadastrado (FA01), com a data da última pendência registrada.',
  })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente ADMIN pode consultar as pendências.' })
  async listEmailPendencies(): Promise<Response<DentistEmailPendencyItem[]>> {
    return this.dentistReportService.listEmailPendencies();
  }
}
