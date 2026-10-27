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
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { ParseMongoIdPipe } from '../../commons/pipes/parse-mongo-id.pipe.js';
import type { Response } from '../../commons/response/response.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { CreateUserDto } from '../DTOs/create-user.dto.js';
import { DeactivateUserParamsDto } from '../DTOs/deactivate-user.params.dto.js';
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
  @ApiOperation({ summary: 'Cadastrar novo usuário' })
  async createUser(
    @Body() dto: CreateUserDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.createUser(dto);
  }

  @Get('getall-users')
  @ApiOperation({ summary: 'Listar todos os usuários' })
  async getAllUsers(): Promise<Response<UserResponse[]>> {
    return this.adminService.getAllUsers();
  }

  @Patch('update-user/:id')
  @ApiOperation({ summary: 'Atualizar dados de um usuário' })
  @ApiParam({ name: 'id', description: 'ObjectId do usuário' })
  async updateUser(
    @Param('id', new ParseMongoIdPipe('id')) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.updateUser(id, dto);
  }

  @Patch('deactivate-user/:id')
  @ApiOperation({ summary: 'Desativar um usuário' })
  @ApiParam({ name: 'id', description: 'ObjectId do usuário' })
  async deactivateUser(
    @Param() params: DeactivateUserParamsDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.deactivateUser(params.id);
  }
}
