import { Body, Controller, HttpCode, Inject, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import type { Response } from '../../commons/response/response.js';
import { extractClientIp } from '../../commons/utils/request-ip.util.js';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { LoginDto } from '../DTOs/login.dto.js';
import { LoginResponse } from '../DTOs/login-response.dto.js';
import { LOGIN_SERVICE_TOKEN } from '../interfaces/login.service.interface.js';
import type { ILoginService } from '../interfaces/login.service.interface.js';

@ApiTags('Login')
@Controller('login')
export class LoginController {
  constructor(
    @Inject(LOGIN_SERVICE_TOKEN) private readonly loginService: ILoginService,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiResponse({ status: 200, description: 'Login realizado com sucesso. Retorna o token JWT.' })
  @ApiResponse({ status: 400, description: 'Dados de entrada inválidos.' })
  @ApiResponse({ status: 401, description: 'E-mail ou senha incorretos.' })
  @ApiResponse({ status: 403, description: 'Usuário inativo.' })
  @ApiResponse({ status: 429, description: 'Conta temporariamente bloqueada por excesso de tentativas.' })
  async login(
    @Body() dto: LoginDto,
    @Req() request: Request,
  ): Promise<Response<LoginResponse>> {
    return this.loginService.login(dto, extractClientIp(request));
  }
}
