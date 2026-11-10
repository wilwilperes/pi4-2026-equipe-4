import { Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from '../../commons/response/response.js';
import { ForgotPasswordDto } from '../DTOs/forgot-password.dto.js';
import { ResetPasswordDto } from '../DTOs/reset-password.dto.js';
import { VerifyResetCodeDto } from '../DTOs/verify-reset-code.dto.js';
import {
  PASSWORD_RESET_SERVICE_TOKEN,
  type IPasswordResetService,
  type VerifyResetCodeResult,
} from '../interfaces/password-reset.service.interface.js';

@ApiTags('Auth')
@Controller('auth')
export class PasswordResetController {
  constructor(
    @Inject(PASSWORD_RESET_SERVICE_TOKEN)
    private readonly passwordResetService: IPasswordResetService,
  ) {}

  @Post('forgot-password')
  @HttpCode(200)
  @ApiResponse({ status: 200, description: 'Se o e-mail existir, um código de verificação foi enviado.' })
  @ApiResponse({ status: 400, description: 'E-mail em formato inválido.' })
  async forgotPassword(
    @Body() dto: ForgotPasswordDto,
  ): Promise<Response<null>> {
    return this.passwordResetService.requestResetCode(dto);
  }

  @Post('verify-reset-code')
  @HttpCode(200)
  @ApiResponse({ status: 200, description: 'Código verificado com sucesso. Token temporário de redefinição retornado.' })
  @ApiResponse({ status: 400, description: 'Código inválido, expirado ou já utilizado.' })
  async verifyResetCode(
    @Body() dto: VerifyResetCodeDto,
  ): Promise<Response<VerifyResetCodeResult>> {
    return this.passwordResetService.verifyResetCode(dto);
  }

  @Post('reset-password')
  @HttpCode(200)
  @ApiResponse({ status: 200, description: 'Senha redefinida com sucesso.' })
  @ApiResponse({ status: 400, description: 'Token de redefinição inválido, expirado ou já utilizado.' })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
  ): Promise<Response<null>> {
    return this.passwordResetService.resetPassword(dto);
  }
}
