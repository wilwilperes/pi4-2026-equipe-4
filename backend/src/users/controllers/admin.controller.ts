import {
  Body,
  Controller,
  Inject,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { Response } from '../../commons/response/response.js';
import { ApiBearerAuth } from '@nestjs/swagger';
import { AdminGuard } from '../guards/admin.guard.js';
import { CreateUserDto } from '../DTOs/create-user.dto.js';
import { DeactivateUserParamsDto } from '../DTOs/deactivate-user.params.dto.js';
import { ReactivateUserParamsDto } from '../DTOs/reactivate-user.params.dto.js';
import { UserResponse } from '../DTOs/user-response.dto.js';
import { ADMIN_SERVICE_TOKEN } from '../interfaces/admin.service.interface.js';
import type { IAdminService } from '../interfaces/admin.service.interface.js';

@ApiBearerAuth()
@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(
    @Inject(ADMIN_SERVICE_TOKEN) private readonly adminService: IAdminService,
  ) {}

  @Post('create-user')
  async createUser(
    @Body() dto: CreateUserDto,
  ): Promise<Response<UserResponse>> {
    return this.adminService.createUser(dto);
  }

  @Patch('deactivate-user/:id')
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
