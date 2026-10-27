import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,
  Put,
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
import { Roles } from '../../users/decorators/roles.decorator.js';
import { AdminGuard } from '../../users/guards/admin.guard.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import { CreateProfessionalDto } from '../DTOs/create-professional.dto.js';
import { ProfessionalResponse } from '../DTOs/professional-response.dto.js';
import { SetRepassRuleDto } from '../DTOs/set-repass-rule.dto.js';
import type { IProfessionalService } from '../interfaces/professional.service.interface.js';
import { PROFESSIONAL_SERVICE_TOKEN } from '../interfaces/professional.service.interface.js';

@ApiTags('Profissionais e regras de repasse')
@ApiBearerAuth()
@Controller('professionals')
export class ProfessionalsController {
  constructor(
    @Inject(PROFESSIONAL_SERVICE_TOKEN)
    private readonly professionalService: IProfessionalService,
  ) {}

  @Post('create-professional')
  @UseGuards(AdminGuard)
  @ApiOperation({
    summary: 'Cadastrar profissional',
    description: 'Requer perfil de ADMIN. Permite vincular dados bancários e regras contratuais iniciais.',
  })
  @ApiResponse({ status: 201, description: 'Profissional cadastrado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados cadastrais ou de contratos inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem cadastrar profissionais.' })
  @ApiResponse({ status: 404, description: 'Procedimento informado no contrato não encontrado.' })
  @ApiResponse({ status: 409, description: 'Já existe um profissional cadastrado com este e-mail.' })
  @ApiResponse({ status: 422, description: 'Procedimento inativo não pode ser vinculado a contratos.' })
  async create(
    @Body() dto: CreateProfessionalDto,
  ): Promise<Response<ProfessionalResponse>> {
    return this.professionalService.create(dto);
  }

  @Get('getall-professionals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN, Funcao.ATENDENTE)
  @ApiOperation({ summary: 'Listar profissionais', description: 'Requer autenticação e perfil ADMIN ou ATENDENTE.' })
  @ApiResponse({ status: 200, description: 'Profissionais listados.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async getAll(): Promise<Response<ProfessionalResponse[]>> {
    return this.professionalService.getAll();
  }

  @Put(':profissionalId/repasses/:procedimentoId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Funcao.ADMIN)
  @ApiOperation({
    summary: 'Criar ou atualizar a regra de repasse',
    description: 'Percentuais devem estar entre 0 e 100. A regra é aplicada somente a novos atendimentos; os valores já congelados em serviços existentes não são recalculados.',
  })
  @ApiParam({ name: 'profissionalId', description: 'ObjectId do profissional', example: '507f1f77bcf86cd799439012' })
  @ApiParam({ name: 'procedimentoId', description: 'ObjectId do procedimento', example: '507f1f77bcf86cd799439013' })
  @ApiResponse({ status: 200, description: 'Regra criada ou atualizada.' })
  @ApiResponse({ status: 400, description: 'ID_INVALIDO ou PERCENTUAL_INVALIDO.', schema: { example: { codigo: 'PERCENTUAL_INVALIDO', mensagem: 'O percentual deve estar entre 0 e 100.' } } })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente ADMIN pode configurar regras.' })
  @ApiResponse({ status: 404, description: 'Profissional ou procedimento não encontrado.', schema: { example: { codigo: 'PROFISSIONAL_NAO_ENCONTRADO', mensagem: 'Profissional não encontrado.' } } })
  @ApiResponse({ status: 422, description: 'Profissional ou procedimento inativo.', schema: { example: { codigo: 'PROCEDIMENTO_INATIVO', mensagem: 'Não é possível configurar repasse para procedimento inativo.' } } })
  async setRepassRule(
    @Param('profissionalId', new ParseMongoIdPipe('profissionalId')) profissionalId: string,
    @Param('procedimentoId', new ParseMongoIdPipe('procedimentoId')) procedimentoId: string,
    @Body() dto: SetRepassRuleDto,
  ): Promise<Response<{ profissionalId: string; procedimentoId: string; percentualPadrao: number; percentualComInsumoClinica: number }>> {
    return this.professionalService.setRepassRule(profissionalId, procedimentoId, dto);
  }
}
