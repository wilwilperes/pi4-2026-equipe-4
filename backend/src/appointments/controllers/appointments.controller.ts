import {
  Body,
  Controller,
  Inject,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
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
