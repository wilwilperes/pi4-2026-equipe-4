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
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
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

@ApiTags('Financeiro')
@ApiBearerAuth()
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class FinanceController {
  constructor(
    @Inject(FINANCE_SERVICE_TOKEN)
    private readonly financeService: IFinanceService,
  ) {}

  @Get('servicos/getall-services')
  @Roles(Funcao.ADMIN)
  @ApiOperation({ summary: 'Consultar histórico geral de serviços' })
  listServices(@Query() query: ListServicesQuery): Response<ServiceListResult> {
    return this.financeService.listServices(query);
  }

  @Get('profissionais/get-professional-services/:profissionalId')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiOperation({ summary: 'Consultar histórico de serviços por profissional' })
  @ApiParam({ name: 'profissionalId', description: 'ObjectId do profissional' })
  listByProfessional(
    @Param('profissionalId', new ParseMongoIdPipe('profissionalId'))
    profissionalId: string,
    @Query() query: ProfessionalServicesQuery,
  ): Response<ProfessionalServicesResult> {
    return this.financeService.listByProfessional(profissionalId, query);
  }

  @Get('repasses/get-pending-repasses')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiOperation({ summary: 'Listar repasses pendentes' })
  listPendingTransfers(
    @Query() query: PendingTransfersQuery,
  ): Response<PendingTransfersResult> {
    return this.financeService.listPendingTransfers(query);
  }

  @Patch('servicos/pay-repasse/:servicoId')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiOperation({ summary: 'Quitar repasse de serviço' })
  @ApiParam({ name: 'servicoId', description: 'ObjectId do serviço realizado' })
  payTransfer(
    @Param('servicoId', new ParseMongoIdPipe('servicoId')) servicoId: string,
    @Body() dto: PayTransferDto,
  ): Response<PayTransferResult> {
    return this.financeService.payTransfer(servicoId, dto);
  }

  @Get('relatorios/get-financial-report')
  @Roles(Funcao.ADMIN)
  @ApiOperation({ summary: 'Gerar relatório financeiro por período' })
  financialReport(
    @Query() query: FinancialReportQuery,
  ): Response<FinancialReportResult> {
    return this.financeService.financialReport(query);
  }
}
