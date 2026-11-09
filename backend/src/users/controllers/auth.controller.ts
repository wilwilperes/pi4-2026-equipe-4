import { Controller, Get, Inject, Request, UseGuards } from '@nestjs/common';
import type { Response } from '../../commons/response/response.js';
import { ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../strategies/jwt.strategy.js';
import { UserResponse } from '../DTOs/user-response.dto.js';
import { AUTH_SERVICE_TOKEN } from '../interfaces/auth.service.interface.js';
import type { IAuthService } from '../interfaces/auth.service.interface.js';

@ApiBearerAuth()
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AUTH_SERVICE_TOKEN) private readonly authService: IAuthService,
  ) {}

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiResponse({ status: 200, description: 'Dados do usuário autenticado retornados com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  async me(
    @Request() request: AuthenticatedRequest,
  ): Promise<Response<UserResponse>> {
    return this.authService.me(request.user.id);
  }
}
