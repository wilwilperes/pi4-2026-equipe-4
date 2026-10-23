import {
  Body,
  Controller,
  Inject,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import type { AuthenticatedRequest } from '../../users/strategies/jwt.strategy.js';
import { CreateAppointmentDto } from '../DTOs/create-appointment.dto.js';
import { AppointmentResponse } from '../DTOs/appointment-response.dto.js';
import type { IAppointmentService } from '../interfaces/appointment.service.interface.js';
import { APPOINTMENT_SERVICE_TOKEN } from '../interfaces/appointment.service.interface.js';

@ApiTags('Serviços')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(
    @Inject(APPOINTMENT_SERVICE_TOKEN)
    private readonly appointmentService: IAppointmentService,
  ) {}

  @Post('register-appointment/:profissionalId/:procedimentoId/:pacienteId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiOperation({ summary: 'Registrar serviço realizado', description: 'Valida a existência e a situação do profissional, procedimento e paciente; exige regra de repasse configurada e congela o percentual e os valores financeiros usados no atendimento.' })
  @ApiParam({ name: 'profissionalId', description: 'ObjectId do profissional', example: '507f1f77bcf86cd799439012' })
  @ApiParam({ name: 'procedimentoId', description: 'ObjectId do procedimento', example: '507f1f77bcf86cd799439013' })
  @ApiParam({ name: 'pacienteId', description: 'ObjectId do paciente', example: '507f1f77bcf86cd799439011' })
  @ApiResponse({ status: 201, description: 'Serviço registrado e repasse inicializado como PENDENTE.' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA ou dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Profissional, procedimento ou paciente não encontrado.' })
  @ApiResponse({ status: 422, description: 'PROFISSIONAL_INATIVO, PROCEDIMENTO_INATIVO ou REGRA_REPASSE_NAO_CONFIGURADA.' })
  async create(
    @Body() dto: CreateAppointmentDto,
    @Param('profissionalId', new ParseMongoIdPipe('profissionalId'))
    profissionalId: string,
    @Param('procedimentoId', new ParseMongoIdPipe('procedimentoId'))
    procedimentoId: string,
    @Param('pacienteId', new ParseMongoIdPipe('pacienteId'))
    pacienteId: string,
    @Request() request: AuthenticatedRequest,
  ): Promise<Response<AppointmentResponse>> {
    return this.appointmentService.create(dto, request.user.id, {
      profissionalId,
      procedimentoId,
      pacienteId,
    });
  }
}
