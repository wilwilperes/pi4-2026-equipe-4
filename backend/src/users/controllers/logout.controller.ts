import {
  Controller,
  Headers,
  HttpCode,
  Inject,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { Response } from '../../commons/response/response.js';
import { extractClientIp } from '../../commons/utils/request-ip.util.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { LOGOUT_SERVICE_TOKEN } from '../interfaces/logout.service.interface.js';
import type { ILogoutService } from '../interfaces/logout.service.interface.js';
import type { AuthenticatedRequest } from '../strategies/jwt.strategy.js';

@ApiTags('Logout')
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
  @ApiResponse({ status: 200, description: 'Logout realizado com sucesso. Token invalidado.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  async logout(
    @Headers('authorization') authorization: string | undefined,
    @Req() request: AuthenticatedRequest,
  ): Promise<Response<null>> {
    const token = authorization?.replace(/^Bearer\s+/i, '') ?? '';
    return this.logoutService.logout(token, request.user, extractClientIp(request));
  }
}
