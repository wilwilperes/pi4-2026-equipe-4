import { Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';
import type { Response } from '../../commons/response/response.js';
import { LoginDto } from '../DTOs/login.dto.js';
import { LoginResponse } from '../DTOs/login-response.dto.js';
import { LOGIN_SERVICE_TOKEN } from '../interfaces/login.service.interface.js';
import type { ILoginService } from '../interfaces/login.service.interface.js';

@Controller('login')
export class LoginController {
  constructor(
    @Inject(LOGIN_SERVICE_TOKEN) private readonly loginService: ILoginService,
  ) {}

  @Post()
  @HttpCode(200)
  async login(@Body() dto: LoginDto): Promise<Response<LoginResponse>> {
    return this.loginService.login(dto);
  }
}
