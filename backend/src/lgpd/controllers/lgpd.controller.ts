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
import { Funcao, StatusSolicitacaoLgpd, TipoTitularLgpd } from '@prisma/client';
import type { Response } from '../../commons/response/response.js';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import { Roles } from '../../users/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../users/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../users/guards/roles.guard.js';
import type { AuthenticatedRequest } from '../../users/strategies/jwt.strategy.js';
import { CreateLgpdRequestDto } from '../DTOs/create-lgpd-request.dto.js';
import type {
  SolicitacaoLgpdResponse,
  TitularDataResponse,
} from '../DTOs/lgpd-response.dto.js';
import {
  LGPD_SERVICE_TOKEN,
  type ILgpdService,
} from '../interfaces/lgpd.service.interface.js';

@ApiTags('LGPD')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Funcao.ADMIN)
@Controller('lgpd')
export class LgpdController {
  constructor(
    @Inject(LGPD_SERVICE_TOKEN)
    private readonly lgpdService: ILgpdService,
  ) {}

  @Get('get-titular/:tipoTitular/:id')
  @ApiParam({ name: 'tipoTitular', enum: TipoTitularLgpd })
  @ApiParam({ name: 'id', description: 'ObjectId do titular' })
  @ApiResponse({ status: 200, description: 'Titular localizado.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Não existem dados pessoais correspondentes a este titular.' })
  async localizarTitular(
    @Param('tipoTitular') tipoTitular: TipoTitularLgpd,
    @Param('id', ParseMongoIdPipe) id: string,
  ): Promise<Response<TitularDataResponse>> {
    return this.lgpdService.localizarTitular(id, tipoTitular);
  }

  @Post('create-solicitacao')
  @ApiResponse({ status: 201, description: 'Solicitação LGPD criada com status PENDENTE.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Titular não encontrado.' })
  async criarSolicitacao(
    @Body() dto: CreateLgpdRequestDto,
    @Request() request: AuthenticatedRequest,
  ): Promise<Response<SolicitacaoLgpdResponse>> {
    return this.lgpdService.criarSolicitacao(dto, request.user.id);
  }

  @Get('getall-solicitacoes')
  @ApiQuery({ name: 'status', enum: StatusSolicitacaoLgpd, required: false })
  @ApiResponse({ status: 200, description: 'Lista de solicitações retornada com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  async listarSolicitacoes(
    @Query('status') filtroStatus?: StatusSolicitacaoLgpd,
  ): Promise<Response<SolicitacaoLgpdResponse[]>> {
    return this.lgpdService.listarSolicitacoes(filtroStatus);
  }

  @Patch('concluir-solicitacao/:id')
  @ApiParam({ name: 'id', description: 'ObjectId da solicitação LGPD' })
  @ApiResponse({ status: 200, description: 'Solicitação concluída e ação executada.' })
  @ApiResponse({ status: 400, description: 'Solicitação já foi processada.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Solicitação não encontrada.' })
  async concluirSolicitacao(
    @Param('id', ParseMongoIdPipe) id: string,
    @Request() request: AuthenticatedRequest,
  ): Promise<Response<SolicitacaoLgpdResponse>> {
    return this.lgpdService.concluirSolicitacao(id, request.user.id);
  }

  @Patch('indeferir-solicitacao/:id')
  @ApiParam({ name: 'id', description: 'ObjectId da solicitação LGPD' })
  @ApiResponse({ status: 200, description: 'Solicitação indeferida.' })
  @ApiResponse({ status: 400, description: 'Solicitação já foi processada.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Perfil sem permissão.' })
  @ApiResponse({ status: 404, description: 'Solicitação não encontrada.' })
  async indeferirSolicitacao(
    @Param('id', ParseMongoIdPipe) id: string,
    @Request() request: AuthenticatedRequest,
  ): Promise<Response<SolicitacaoLgpdResponse>> {
    return this.lgpdService.indeferirSolicitacao(id, request.user.id);
  }
}
