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
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import { CreateProcedureDto } from '../DTOs/create-procedure.dto.js';
import { ProcedureResponse } from '../DTOs/procedure-response.dto.js';
import { UpdateProcedureDto } from '../DTOs/update-procedure.dto.js';
import type { IProcedureService } from '../interfaces/procedure.service.interface.js';
import { PROCEDURE_SERVICE_TOKEN } from '../interfaces/procedure.service.interface.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { AdminGuard } from '../../users/guards/admin.guard.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';

@ApiTags('Procedimentos')
@ApiBearerAuth()
@Controller('procedures')
export class ProceduresController {
  constructor(
    @Inject(PROCEDURE_SERVICE_TOKEN)
    private readonly procedureService: IProcedureService,
  ) {}

  @Post('create-procedure')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Criar procedimento' })
  @ApiResponse({ status: 201, description: 'Procedimento criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem criar procedimentos.' })
  async create(
    @Body() dto: CreateProcedureDto,
  ): Promise<Response<ProcedureResponse>> {
    return this.procedureService.create(dto);
  }

  @Get('getall-procedures')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiOperation({ summary: 'Listar todos os procedimentos' })
  @ApiResponse({ status: 200, description: 'Procedimentos listados com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getAll(): Promise<Response<ProcedureResponse[]>> {
    return this.procedureService.getAll();
  }

  @Get('get-procedure/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiOperation({ summary: 'Consultar procedimento por ID' })
  @ApiParam({ name: 'id', description: 'ObjectId do procedimento', example: '507f1f77bcf86cd799439013' })
  @ApiResponse({ status: 200, description: 'Procedimento encontrado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Procedimento não encontrado.' })
  async getById(
    @Param('id', ParseMongoIdPipe) id: string,
  ): Promise<Response<ProcedureResponse>> {
    return this.procedureService.getById(id);
  }

  @Patch('update-procedure/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Atualizar procedimento' })
  @ApiParam({ name: 'id', description: 'ObjectId do procedimento', example: '507f1f77bcf86cd799439013' })
  @ApiResponse({ status: 200, description: 'Procedimento atualizado com sucesso.' })
  @ApiResponse({ status: 400, description: 'DADOS_INVALIDOS ou dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem atualizar procedimentos.' })
  @ApiResponse({ status: 404, description: 'Procedimento não encontrado.' })
  async update(
    @Param('id', ParseMongoIdPipe) id: string,
    @Body() dto: UpdateProcedureDto,
  ): Promise<Response<ProcedureResponse>> {
    return this.procedureService.update(id, dto);
  }

  @Delete('delete-procedure/:id')
  @UseGuards(AdminGuard)
  @ApiOperation({ summary: 'Desativar procedimento (exclusão lógica)' })
  @ApiParam({ name: 'id', description: 'ObjectId do procedimento', example: '507f1f77bcf86cd799439013' })
  @ApiResponse({ status: 200, description: 'Procedimento desativado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem desativar procedimentos.' })
  @ApiResponse({ status: 404, description: 'Procedimento não encontrado.' })
  @ApiResponse({ status: 422, description: 'PROCEDIMENTO_JA_DESATIVADO.' })
  async delete(
    @Param('id', ParseMongoIdPipe) id: string,
  ): Promise<Response<{ id: string; ativo: boolean }>> {
    return this.procedureService.delete(id);
  }
}
