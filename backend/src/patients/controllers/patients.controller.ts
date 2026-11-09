import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import { CreatePatientDto } from '../DTOs/create-patient.dto.js';
import { PatientResponse } from '../DTOs/patient-response.dto.js';
import { UpdatePatientDto } from '../DTOs/update-patient.dto.js';
import {
  PATIENT_SERVICE_TOKEN,
  type IPatientService,
} from '../interfaces/patient.service.interface.js';

@ApiTags('Pacientes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Funcao.ADMIN, Funcao.ATENDENTE)
@Controller('patients')
export class PatientsController {
  constructor(
    @Inject(PATIENT_SERVICE_TOKEN)
    private readonly patientService: IPatientService,
  ) {}

  @Post('create-patient')
  @ApiResponse({ status: 201, description: 'Paciente cadastrado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 409, description: 'Já existe um paciente cadastrado com este CPF.' })
  async create(
    @Body() dto: CreatePatientDto,
  ): Promise<Response<PatientResponse>> {
    return this.patientService.create(dto);
  }

  @Get('getall-patients')
  @ApiResponse({ status: 200, description: 'Lista de pacientes retornada com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getAll(): Promise<Response<PatientResponse[]>> {
    return this.patientService.getAll();
  }

  @Get('get-patient/:id')
  @ApiParam({ name: 'id', description: 'ObjectId do paciente' })
  @ApiResponse({ status: 200, description: 'Paciente encontrado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Paciente não encontrado.' })
  async getById(
    @Param('id', ParseMongoIdPipe) id: string,
  ): Promise<Response<PatientResponse>> {
    return this.patientService.getById(id);
  }

  @Patch('update-patient/:id')
  @ApiParam({ name: 'id', description: 'ObjectId do paciente' })
  @ApiResponse({ status: 200, description: 'Dados do paciente atualizados com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Paciente não encontrado.' })
  @ApiResponse({ status: 409, description: 'Já existe um paciente cadastrado com este CPF.' })
  async update(
    @Param('id', ParseMongoIdPipe) id: string,
    @Body() dto: UpdatePatientDto,
  ): Promise<Response<PatientResponse>> {
    return this.patientService.update(id, dto);
  }

  @Delete('delete-patient/:id')
  @ApiParam({ name: 'id', description: 'ObjectId do paciente' })
  @ApiResponse({ status: 200, description: 'Paciente removido com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Paciente não encontrado.' })
  async remove(
    @Param('id', ParseMongoIdPipe) id: string,
  ): Promise<Response<null>> {
    return this.patientService.delete(id);
  }
}
