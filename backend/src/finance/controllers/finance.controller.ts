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
import { ApiBearerAuth, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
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
  @ApiResponse({ status: 200, description: 'Lista de serviços retornada com sucesso.' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA ou PERIODO_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente ADMIN pode listar todos os serviços.' })
  listServices(@Query() query: ListServicesQuery): Response<ServiceListResult> {
    return this.financeService.listServices(query);
  }

  @Get('profissionais/get-professional-services/:profissionalId')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiParam({ name: 'profissionalId', description: 'ObjectId do profissional' })
  @ApiResponse({ status: 200, description: 'Serviços do profissional retornados com sucesso.' })
  @ApiResponse({ status: 400, description: 'ID_INVALIDO, DATA_INVALIDA ou PERIODO_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Profissional não encontrado.' })
  listByProfessional(
    @Param('profissionalId', new ParseMongoIdPipe('profissionalId'))
    profissionalId: string,
    @Query() query: ProfessionalServicesQuery,
  ): Response<ProfessionalServicesResult> {
    return this.financeService.listByProfessional(profissionalId, query);
  }

  @Get('repasses/get-pending-repasses')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiResponse({ status: 200, description: 'Lista de repasses pendentes retornada com sucesso.' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA ou PERIODO_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  listPendingTransfers(
    @Query() query: PendingTransfersQuery,
  ): Response<PendingTransfersResult> {
    return this.financeService.listPendingTransfers(query);
  }

  @Patch('servicos/pay-repasse/:servicoId')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiParam({ name: 'servicoId', description: 'ObjectId do serviço realizado' })
  @ApiResponse({ status: 200, description: 'Repasse marcado como PAGO com sucesso.' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA ou dataRepasse em formato inválido.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Serviço realizado não encontrado.' })
  @ApiResponse({ status: 409, description: 'REPASSE_JA_PAGO ou REPASSE_ESTORNADO.' })
  payTransfer(
    @Param('servicoId', new ParseMongoIdPipe('servicoId')) servicoId: string,
    @Body() dto: PayTransferDto,
  ): Response<PayTransferResult> {
    return this.financeService.payTransfer(servicoId, dto);
  }

  @Get('relatorios/get-financial-report')
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiResponse({ status: 200, description: 'Relatório financeiro consolidado do período gerado com sucesso.' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA ou PERIODO_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async financialReport(
    @Query() query: FinancialReportQuery,
  ): Promise<Response<FinancialReportResult>> {
    return this.financeService.financialReport(query);
  }
}
