import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import type { Response } from '../../commons/response/response.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { CreateUserDto } from '../DTOs/create-user.dto.js';
import { DeactivateUserParamsDto } from '../DTOs/deactivate-user.params.dto.js';
import { ReactivateUserParamsDto } from '../DTOs/reactivate-user.params.dto.js';
import { UpdateUserDto } from '../DTOs/update-user.dto.js';
import { UserResponse } from '../DTOs/user-response.dto.js';
import { ADMIN_SERVICE_TOKEN } from '../interfaces/admin.service.interface.js';
import type { IAdminService } from '../interfaces/admin.service.interface.js';

@ApiTags('Administrador')
@ApiBearerAuth()
@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(
    @Inject(ADMIN_SERVICE_TOKEN) private readonly adminService: IAdminService,
  ) {}

  @Post('create-user')
  @ApiResponse({ status: 201, description: 'Usuário criado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem criar usuários.' })
  @ApiResponse({ status: 409, description: 'Já existe um usuário cadastrado com este e-mail.' })
  async createUser(
    @Body() dto: CreateUserDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.createUser(dto);
  }

  @Get('getall-users')
  @ApiResponse({ status: 200, description: 'Lista de usuários retornada com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem listar usuários.' })
  async getAllUsers(): Promise<Response<UserResponse[]>> {
    return this.adminService.getAllUsers();
  }

  @Patch('update-user/:id')
  @ApiParam({ name: 'id', description: 'ObjectId do usuário' })
  @ApiResponse({ status: 200, description: 'Dados do usuário atualizados com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem atualizar usuários.' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado.' })
  async updateUser(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.updateUser(id, dto);
  }

  @Patch('deactivate-user/:id')
  @ApiParam({ name: 'id', description: 'ObjectId do usuário' })
  @ApiResponse({ status: 200, description: 'Usuário desativado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Somente administradores podem desativar usuários.' })
  @ApiResponse({ status: 404, description: 'Usuário não encontrado.' })
  @ApiResponse({ status: 422, description: 'Usuário já está inativo.' })
  async deactivateUser(
    @Param() params: DeactivateUserParamsDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.deactivateUser(params.id);
  }

  @Patch('reactivate-user/:id')
  async reactivateUser(
    @Param() params: ReactivateUserParamsDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.reactivateUser(params.id);
  }
}
