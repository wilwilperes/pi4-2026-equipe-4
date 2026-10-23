import { Controller, Get, Inject, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import { AppointmentHistoryQueryDto } from '../DTOs/appointment-history-query.dto.js';
import { AppointmentResponse } from '../DTOs/appointment-response.dto.js';
import type { IAppointmentService } from '../interfaces/appointment.service.interface.js';
import { APPOINTMENT_SERVICE_TOKEN } from '../interfaces/appointment.service.interface.js';

@ApiTags('Serviços')
@ApiBearerAuth()
@Controller('servicos')
export class ServicesController {
  constructor(
    @Inject(APPOINTMENT_SERVICE_TOKEN)
    private readonly appointmentService: IAppointmentService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN)
  @ApiOperation({
    summary: 'Consultar histórico geral de serviços',
    description: 'Somente ADMIN. Filtros opcionais: inicio/fim em DD/MM/AAAA, profissionalId, procedimentoId e statusRepasse. Os valores financeiros apresentados são os congelados no atendimento, e não os da regra atual.',
  })
  @ApiQuery({ name: 'inicio', required: false, example: '01/11/2026' })
  @ApiQuery({ name: 'fim', required: false, example: '30/11/2026' })
  @ApiQuery({ name: 'profissionalId', required: false, example: '507f1f77bcf86cd799439012' })
  @ApiQuery({ name: 'procedimentoId', required: false, example: '507f1f77bcf86cd799439013' })
  @ApiQuery({ name: 'statusRepasse', required: false, enum: ['PENDENTE', 'PAGO', 'ESTORNADO'] })
  @ApiResponse({ status: 200, description: 'Histórico retornado. Quando não há registros, total=0 e servicos=[].' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA, PERIODO_INVALIDO, ID_INVALIDO ou filtro inválido.', schema: { example: { codigo: 'PERIODO_INVALIDO', mensagem: 'A data inicial deve ser anterior ou igual à data final.' } } })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente ADMIN pode consultar o histórico geral.' })
  async getHistory(
    @Query() query: AppointmentHistoryQueryDto,
  ): Promise<Response<{ total: number; servicos: AppointmentResponse[]; mensagem?: string }>> {
    return this.appointmentService.getHistory(query);
  }
}
