import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import type { AuthenticatedRequest } from '../../users/strategies/jwt.strategy.js';
import { AppointmentHistoryQueryDto } from '../DTOs/appointment-history-query.dto.js';
import { AppointmentResponse } from '../DTOs/appointment-response.dto.js';
import { RevertPayoutDto } from '../DTOs/revert-payout.dto.js';
import type { IAppointmentService } from '../interfaces/appointment.service.interface.js';
import { APPOINTMENT_SERVICE_TOKEN } from '../interfaces/appointment.service.interface.js';

@ApiTags('Repasses')
@ApiBearerAuth()
@Controller('repasses')
export class PayoutsController {
  constructor(
    @Inject(APPOINTMENT_SERVICE_TOKEN)
    private readonly appointmentService: IAppointmentService,
  ) {}

  @Get('pendentes')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiOperation({
    summary: 'Listar repasses pendentes',
    description: 'Retorna somente serviços com statusRepasse=PENDENTE. Filtros opcionais: inicio/fim em DD/MM/AAAA e profissionalId.',
  })
  @ApiQuery({ name: 'inicio', required: false, example: '01/11/2026' })
  @ApiQuery({ name: 'fim', required: false, example: '30/11/2026' })
  @ApiQuery({ name: 'profissionalId', required: false, example: '507f1f77bcf86cd799439012' })
  @ApiResponse({ status: 200, description: 'Lista de repasses pendentes; pode retornar total=0.' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA, PERIODO_INVALIDO, ID_INVALIDO ou filtro inválido.', schema: { example: { codigo: 'DATA_INVALIDA', mensagem: 'A data deve usar DD/MM/AAAA e existir no calendário.' } } })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getPending(
    @Query() query: AppointmentHistoryQueryDto,
  ): Promise<Response<{ total: number; servicos: AppointmentResponse[]; mensagem?: string }>> {
    return this.appointmentService.getPendingRepasse(query);
  }

  @Patch('pay-repasse/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN)
  @ApiOperation({ summary: 'Marcar repasse como pago' })
  @ApiParam({ name: 'id', description: 'ObjectId do serviço', example: '507f1f77bcf86cd799439014' })
  @ApiResponse({ status: 200, description: 'Repasse marcado como pago com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem pagar repasses.' })
  @ApiResponse({ status: 404, description: 'Serviço realizado não encontrado.' })
  @ApiResponse({ status: 422, description: 'REPASSE_NAO_ESTA_PENDENTE ou SERVICO_CANCELADO.' })
  async payRepasse(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
  ): Promise<Response<AppointmentResponse>> {
    return this.appointmentService.payRepasse(id);
  }

  @Patch('revert-repasse/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN)
  @ApiOperation({ summary: 'Estornar repasse previamente pago' })
  @ApiParam({ name: 'id', description: 'ObjectId do serviço', example: '507f1f77bcf86cd799439014' })
  @ApiResponse({ status: 200, description: 'Repasse estornado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados de estorno inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem estornar repasses.' })
  @ApiResponse({ status: 404, description: 'Serviço realizado não encontrado.' })
  @ApiResponse({ status: 422, description: 'REPASSE_NAO_PAGO.' })
  async revertRepasse(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
    @Body() dto: RevertPayoutDto,
    @Request() request: AuthenticatedRequest,
  ): Promise<Response<AppointmentResponse>> {
    return this.appointmentService.revertRepasse(id, dto, request.user.id);
  }
}
