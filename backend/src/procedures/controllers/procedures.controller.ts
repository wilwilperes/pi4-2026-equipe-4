import { Body, Controller, Inject, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { Response } from '../../commons/response/response.js';
import { CreateProcedureDto } from '../DTOs/create-procedure.dto.js';
import { ProcedureResponse } from '../DTOs/procedure-response.dto.js';
import type { IProcedureService } from '../interfaces/procedure.service.interface.js';
import { PROCEDURE_SERVICE_TOKEN } from '../interfaces/procedure.service.interface.js';
import { AdminGuard } from '../../users/guards/admin.guard.js';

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
}
