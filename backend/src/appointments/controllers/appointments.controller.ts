import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import type { AuthenticatedRequest } from '../../users/strategies/jwt.strategy.js';
import { CreateAppointmentDto } from '../DTOs/create-appointment.dto.js';
import { AppointmentResponse } from '../DTOs/appointment-response.dto.js';
import { PatientAppointmentsQueryDto } from '../DTOs/patient-appointments-query.dto.js';
import { RegisterServicePaymentDto } from '../DTOs/register-service-payment.dto.js';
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

  @Get('get-appointment/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiParam({ name: 'id', description: 'ObjectId do serviço', example: '507f1f77bcf86cd799439014' })
  @ApiResponse({ status: 200, description: 'Serviço consultado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Serviço realizado não encontrado.' })
  async findById(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
  ): Promise<Response<AppointmentResponse>> {
    return this.appointmentService.findById(id);
  }

  @Get('get-patient-appointments/:pacienteId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiParam({ name: 'pacienteId', description: 'ObjectId do paciente', example: '507f1f77bcf86cd799439011' })
  @ApiQuery({ name: 'inicio', required: false, example: '01/11/2026' })
  @ApiQuery({ name: 'fim', required: false, example: '30/11/2026' })
  @ApiResponse({ status: 200, description: 'Histórico do paciente consultado com sucesso.' })
  @ApiResponse({ status: 400, description: 'DATA_INVALIDA ou PERIODO_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Paciente não encontrado.' })
  async getByPatient(
    @Param('pacienteId', new ParseMongoIdPipe('pacienteId')) pacienteId: string,
    @Query() query: PatientAppointmentsQueryDto,
  ): Promise<Response<{ total: number; servicos: AppointmentResponse[]; mensagem?: string }>> {
    return this.appointmentService.getHistoryByPatient(pacienteId, query);
  }

  @Patch('cancel-appointment/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN)
  @ApiParam({ name: 'id', description: 'ObjectId do serviço', example: '507f1f77bcf86cd799439014' })
  @ApiResponse({ status: 200, description: 'Serviço cancelado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem cancelar serviços.' })
  @ApiResponse({ status: 404, description: 'Serviço realizado não encontrado.' })
  @ApiResponse({ status: 422, description: 'SERVICO_JA_CANCELADO ou REPASSE_JA_PAGO_NAO_PODE_CANCELAR.' })
  async cancel(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
  ): Promise<Response<{ id: string; cancelado: boolean }>> {
    return this.appointmentService.cancel(id);
  }

  @Post('register-service-payment/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiParam({ name: 'id', description: 'ObjectId do serviço', example: '507f1f77bcf86cd799439014' })
  @ApiResponse({ status: 200, description: 'Pagamento do paciente registrado com sucesso e repasse proporcional calculado.' })
  @ApiResponse({ status: 400, description: 'VALOR_EXCEDE_TOTAL, DATA_INVALIDA ou dados inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Serviço realizado não encontrado.' })
  @ApiResponse({ status: 422, description: 'SERVICO_CANCELADO ou SERVICO_JA_QUITADO.' })
  async registerPayment(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
    @Body() dto: RegisterServicePaymentDto,
  ): Promise<Response<AppointmentResponse>> {
    return this.appointmentService.registerPayment(id, dto);
  }
}
