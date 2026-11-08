import { Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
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
  @ApiOperation({
    summary: 'Request password reset verification code by email',
  })
  @ApiResponse({
    status: 200,
    description: 'If the email exists, a verification code has been dispatched.',
  })
  async forgotPassword(
    @Body() dto: ForgotPasswordDto,
  ): Promise<Response<null>> {
    return this.passwordResetService.requestResetCode(dto);
  }

  @Post('verify-reset-code')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Verify code and receive a temporary single-use reset token',
  })
  @ApiResponse({
    status: 200,
    description: 'Code verified successfully, reset token returned.',
  })
  async verifyResetCode(
    @Body() dto: VerifyResetCodeDto,
  ): Promise<Response<VerifyResetCodeResult>> {
    return this.passwordResetService.verifyResetCode(dto);
  }

  @Post('reset-password')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Reset password using the single-use reset token',
  })
  @ApiResponse({
    status: 200,
    description: 'Password reset successfully.',
  })
  async resetPassword(
    @Body() dto: ResetPasswordDto,
  ): Promise<Response<null>> {
    return this.passwordResetService.resetPassword(dto);
  }
}
