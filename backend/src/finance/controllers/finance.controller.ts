import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import type { Response } from '../../commons/response/response.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import {
  FinancialReportQuery,
  ListServicesQuery,
  PayTransferDto,
  PendingTransfersQuery,
  ProfessionalServicesQuery,
} from '../DTOs/finance-query.dto.js';
import type {
  FinancialReportResult,
  PayTransferResult,
  PendingTransfersResult,
  ProfessionalServicesResult,
  ServiceListResult,
} from '../DTOs/finance-response.dto.js';
import type { IFinanceService } from '../interfaces/finance.service.interface.js';
import { FINANCE_SERVICE_TOKEN } from '../interfaces/finance.service.interface.js';

@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class FinanceController {
  constructor(
    @Inject(FINANCE_SERVICE_TOKEN)
    private readonly financeService: IFinanceService,
  ) {}

  /** Contrato 06 - histórico geral de serviços (Administrador). */
  @Get('servicos')
  @Roles(Funcao.ADMIN)
  listServices(@Query() query: ListServicesQuery): Response<ServiceListResult> {
    return this.financeService.listServices(query);
  }

  /** Contrato 07 - histórico por dentista (Administrador e Atendente). */
  @Get('dentistas/:profissionalId/servicos')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  listByProfessional(
    @Param('profissionalId', new ParseMongoIdPipe('profissionalId'))
    profissionalId: string,
    @Query() query: ProfessionalServicesQuery,
  ): Response<ProfessionalServicesResult> {
    return this.financeService.listByProfessional(profissionalId, query);
  }

  /** Contrato 08 - repasses pendentes (Administrador e Atendente). */
  @Get('repasses/pendentes')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  listPendingTransfers(
    @Query() query: PendingTransfersQuery,
  ): Response<PendingTransfersResult> {
    return this.financeService.listPendingTransfers(query);
  }

  /** Contrato 09 - quitar repasse (Administrador e Atendente). */
  @Patch('servicos/:servicoId/repasse')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  payTransfer(
    @Param('servicoId', new ParseMongoIdPipe('servicoId')) servicoId: string,
    @Body() dto: PayTransferDto,
  ): Response<PayTransferResult> {
    return this.financeService.payTransfer(servicoId, dto);
  }

  /** Contrato 10 - relatório financeiro por período (Administrador). */
  @Get('relatorios/financeiro')
  @Roles(Funcao.ADMIN)
  financialReport(
    @Query() query: FinancialReportQuery,
  ): Response<FinancialReportResult> {
    return this.financeService.financialReport(query);
  }
}
