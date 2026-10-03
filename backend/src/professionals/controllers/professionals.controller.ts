import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import type { ProfessionalResponse } from '../DTOs/professional-response.dto.js';
import type { IProfessionalService } from '../interfaces/professional.service.interface.js';
import { PROFESSIONAL_SERVICE_TOKEN } from '../interfaces/professional.service.interface.js';

@ApiBearerAuth()
@Controller('professionals')
export class ProfessionalsController {
  constructor(
    @Inject(PROFESSIONAL_SERVICE_TOKEN)
    private readonly professionalService: IProfessionalService,
  ) {}

  @Get('getall-professionals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  async getAll(): Promise<Response<ProfessionalResponse[]>> {
    return this.professionalService.getAll();
  }
}
