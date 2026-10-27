import type { Response } from '../../commons/response/response.js';
import type { ForgotPasswordDto } from '../DTOs/forgot-password.dto.js';
import type { ResetPasswordDto } from '../DTOs/reset-password.dto.js';
import type { VerifyResetCodeDto } from '../DTOs/verify-reset-code.dto.js';

export const PASSWORD_RESET_SERVICE_TOKEN = Symbol('IPasswordResetService');

export interface VerifyResetCodeResult {
  resetToken: string;
}

export interface IPasswordResetService {
  requestResetCode(dto: ForgotPasswordDto): Promise<Response<null>>;
  verifyResetCode(
    dto: VerifyResetCodeDto,
  ): Promise<Response<VerifyResetCodeResult>>;
  resetPassword(dto: ResetPasswordDto): Promise<Response<null>>;
}
