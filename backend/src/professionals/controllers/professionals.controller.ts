import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { AdminGuard } from '../../users/guards/admin.guard.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import { CreateProfessionalDto } from '../DTOs/create-professional.dto.js';
import { ProfessionalResponse } from '../DTOs/professional-response.dto.js';
import { SetRepassRuleDto } from '../DTOs/set-repass-rule.dto.js';
import { UpdateProfessionalDto } from '../DTOs/update-professional.dto.js';
import type {
  IProfessionalService,
  RepassRuleResponse,
} from '../interfaces/professional.service.interface.js';
import { PROFESSIONAL_SERVICE_TOKEN } from '../interfaces/professional.service.interface.js';

@ApiTags('Profissionais e regras de repasse')
@ApiBearerAuth()
@Controller(['professionals', 'dentistas'])
export class ProfessionalsController {
  constructor(
    @Inject(PROFESSIONAL_SERVICE_TOKEN)
    private readonly professionalService: IProfessionalService,
  ) {}

  @Post('create-professional')
  @UseGuards(AdminGuard)
  @ApiResponse({ status: 201, description: 'Profissional cadastrado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados cadastrais ou de contratos inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem cadastrar profissionais.' })
  @ApiResponse({ status: 404, description: 'Procedimento informado no contrato não encontrado.' })
  @ApiResponse({ status: 409, description: 'Já existe um profissional cadastrado com este e-mail ou CRO.' })
  @ApiResponse({ status: 422, description: 'Procedimento inativo não pode ser vinculado a contratos.' })
  async create(
    @Body() dto: CreateProfessionalDto,
  ): Promise<Response<ProfessionalResponse>> {
    return this.professionalService.create(dto);
  }

  @Get('getall-professionals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiResponse({ status: 200, description: 'Lista de profissionais retornada com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getAll(): Promise<Response<ProfessionalResponse[]>> {
    return this.professionalService.getAll();
  }

  @Get('get-all-activated-professionals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiResponse({ status: 200, description: 'Lista de profissionais ativos retornada com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getAllActivated(): Promise<Response<ProfessionalResponse[]>> {
    return this.professionalService.getAllActive();
  }

  @Get('get-all-deactivated-professionals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiResponse({ status: 200, description: 'Lista de profissionais inativos retornada com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getAllDeactivated(): Promise<Response<ProfessionalResponse[]>> {
    return this.professionalService.getAllInactive();
  }

  @Get('get-professional/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiParam({ name: 'id', description: 'ObjectId do profissional', example: '507f1f77bcf86cd799439012' })
  @ApiResponse({ status: 200, description: 'Profissional encontrado com sucesso.' })
  @ApiResponse({ status: 400, description: 'ID_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Profissional não encontrado.' })
  async getById(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
  ): Promise<Response<ProfessionalResponse>> {
    return this.professionalService.getById(id);
  }

  @Patch('update-professional/:id')
  @UseGuards(AdminGuard)
  @ApiParam({ name: 'id', description: 'ObjectId do profissional', example: '507f1f77bcf86cd799439012' })
  @ApiResponse({ status: 200, description: 'Dados do profissional atualizados com sucesso.' })
  @ApiResponse({ status: 400, description: 'DADOS_INVALIDOS ou ID_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem atualizar profissionais.' })
  @ApiResponse({ status: 404, description: 'Profissional não encontrado.' })
  @ApiResponse({ status: 409, description: 'Já existe um profissional cadastrado com este e-mail ou CRO.' })
  async update(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
    @Body() dto: UpdateProfessionalDto,
  ): Promise<Response<ProfessionalResponse>> {
    return this.professionalService.update(id, dto);
  }

  @Patch('deactivate-professional/:id')
  @UseGuards(AdminGuard)
  @ApiParam({ name: 'id', description: 'ObjectId do profissional', example: '507f1f77bcf86cd799439012' })
  @ApiResponse({ status: 200, description: 'Profissional desativado com sucesso.' })
  @ApiResponse({ status: 400, description: 'ID_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem desativar profissionais.' })
  @ApiResponse({ status: 404, description: 'Profissional não encontrado.' })
  @ApiResponse({ status: 422, description: 'PROFISSIONAL_JA_DESATIVADO.' })
  async deactivate(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
  ): Promise<Response<{ id: string; ativo: boolean }>> {
    return this.professionalService.deactivate(id);
  }

  @Patch('activate-professional/:id')
  @UseGuards(AdminGuard)
  @ApiParam({ name: 'id', description: 'ObjectId do profissional', example: '507f1f77bcf86cd799439012' })
  @ApiResponse({ status: 200, description: 'Profissional reativado com sucesso.' })
  @ApiResponse({ status: 400, description: 'ID_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem reativar profissionais.' })
  @ApiResponse({ status: 404, description: 'Profissional não encontrado.' })
  @ApiResponse({ status: 422, description: 'PROFISSIONAL_JA_ATIVO.' })
  async activate(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
  ): Promise<Response<{ id: string; ativo: boolean }>> {
    return this.professionalService.activate(id);
  }

  @Get(':profissionalId/repasses')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiParam({ name: 'profissionalId', description: 'ObjectId do profissional', example: '507f1f77bcf86cd799439012' })
  @ApiResponse({ status: 200, description: 'Regras de repasse do profissional listadas com sucesso.' })
  @ApiResponse({ status: 400, description: 'ID_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Profissional não encontrado.' })
  async getRepassRules(
    @Param('profissionalId', new ParseMongoIdPipe('profissionalId')) profissionalId: string,
  ): Promise<Response<RepassRuleResponse[]>> {
    return this.professionalService.getRepassRules(profissionalId);
  }

  @Put(':profissionalId/repasses/:procedimentoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN)
  @ApiParam({ name: 'profissionalId', description: 'ObjectId do profissional', example: '507f1f77bcf86cd799439012' })
  @ApiParam({ name: 'procedimentoId', description: 'ObjectId do procedimento', example: '507f1f77bcf86cd799439013' })
  @ApiResponse({ status: 200, description: 'Regra de repasse criada ou atualizada com sucesso.' })
  @ApiResponse({ status: 400, description: 'ID_INVALIDO ou PERCENTUAL_INVALIDO.', schema: { example: { codigo: 'PERCENTUAL_INVALIDO', mensagem: 'O percentual deve estar entre 0 e 100.' } } })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente ADMIN pode configurar regras de repasse.' })
  @ApiResponse({ status: 404, description: 'Profissional ou procedimento não encontrado.' })
  @ApiResponse({ status: 422, description: 'Profissional ou procedimento inativo.' })
  async setRepassRule(
    @Param('profissionalId', new ParseMongoIdPipe('profissionalId')) profissionalId: string,
    @Param('procedimentoId', new ParseMongoIdPipe('procedimentoId')) procedimentoId: string,
    @Body() dto: SetRepassRuleDto,
  ): Promise<Response<RepassRuleResponse>> {
    return this.professionalService.setRepassRule(profissionalId, procedimentoId, dto);
  }

  @Delete(':profissionalId/repasses/:procedimentoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN)
  @ApiParam({ name: 'profissionalId', description: 'ObjectId do profissional', example: '507f1f77bcf86cd799439012' })
  @ApiParam({ name: 'procedimentoId', description: 'ObjectId do procedimento', example: '507f1f77bcf86cd799439013' })
  @ApiResponse({ status: 200, description: 'Regra de repasse removida com sucesso.' })
  @ApiResponse({ status: 400, description: 'ID_INVALIDO.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente ADMIN pode remover regras de repasse.' })
  @ApiResponse({ status: 404, description: 'Profissional ou regra de repasse não encontrada.' })
  async removeRepassRule(
    @Param('profissionalId', new ParseMongoIdPipe('profissionalId')) profissionalId: string,
    @Param('procedimentoId', new ParseMongoIdPipe('procedimentoId')) procedimentoId: string,
  ): Promise<Response<{ profissionalId: string; procedimentoId: string; removido: boolean }>> {
    return this.professionalService.removeRepassRule(profissionalId, procedimentoId);
  }
}
