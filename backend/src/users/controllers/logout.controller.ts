import {
  Controller,
  Headers,
  HttpCode,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { Response } from '../../commons/response/response.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { LOGOUT_SERVICE_TOKEN } from '../interfaces/logout.service.interface.js';
import type { ILogoutService } from '../interfaces/logout.service.interface.js';

@ApiBearerAuth()
@Controller('logout')
export class LogoutController {
  constructor(
    @Inject(LOGOUT_SERVICE_TOKEN)
    private readonly logoutService: ILogoutService,
  ) {}

  @Post()
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async logout(
    @Headers('authorization') authorization?: string,
  ): Promise<Response<null>> {
    const token = authorization?.replace(/^Bearer\s+/i, '') ?? '';
    return this.logoutService.logout(token);
  }
}
