import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { CreateProcedureDto } from '../DTOs/create-procedure.dto.js';
import { ProcedureResponse } from '../DTOs/procedure-response.dto.js';
import type { IProcedureService } from '../interfaces/procedure.service.interface.js';
import { PROCEDURE_SERVICE_TOKEN } from '../interfaces/procedure.service.interface.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { AdminGuard } from '../../users/guards/admin.guard.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';

@ApiBearerAuth()
@Controller('procedures')
export class ProceduresController {
  constructor(
    @Inject(PROCEDURE_SERVICE_TOKEN)
    private readonly procedureService: IProcedureService,
  ) {}

  @Post('create-procedure')
  @UseGuards(AdminGuard)
  async create(
    @Body() dto: CreateProcedureDto,
  ): Promise<Response<ProcedureResponse>> {
    return this.procedureService.create(dto);
  }

  @Get('getall-procedures')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  async getAll(): Promise<Response<ProcedureResponse[]>> {
    return this.procedureService.getAll();
  }
}
