import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { genSalt, hash } from 'bcrypt';
import { randomInt, randomUUID } from 'crypto';
import type { Redis } from 'ioredis';
import { Response } from '../../commons/response/response.js';
import {
  EMAIL_SERVICE_TOKEN,
  type IEmailService,
} from '../../email/interfaces/email.service.interface.js';
import { ForgotPasswordDto } from '../DTOs/forgot-password.dto.js';
import { ResetPasswordDto } from '../DTOs/reset-password.dto.js';
import { VerifyResetCodeDto } from '../DTOs/verify-reset-code.dto.js';
import {
  type IPasswordResetService,
  type VerifyResetCodeResult,
} from '../interfaces/password-reset.service.interface.js';
import {
  USER_REPOSITORY_TOKEN,
  type IUserRepository,
} from '../interfaces/user.repository.interface.js';

@Injectable()
export class PasswordResetService implements IPasswordResetService {
  private readonly codeTtl: number;
  private readonly tokenTtl: number;
  private readonly maxAttempts: number;

  constructor(
    @Inject(USER_REPOSITORY_TOKEN)
    private readonly userRepository: IUserRepository,
    @Inject('REDIS_CLIENT')
    private readonly redis: Redis,
    @Inject(EMAIL_SERVICE_TOKEN)
    private readonly emailService: IEmailService,
    private readonly configService: ConfigService,
  ) {
    this.codeTtl = Number(
      this.configService.get<string>('PASSWORD_RESET_CODE_TTL', '600'),
    );
    this.tokenTtl = Number(
      this.configService.get<string>('PASSWORD_RESET_TOKEN_TTL', '900'),
    );
    this.maxAttempts = Number(
      this.configService.get<string>('PASSWORD_RESET_MAX_ATTEMPTS', '5'),
    );
  }

  async requestResetCode(dto: ForgotPasswordDto): Promise<Response<null>> {
    const cooldownKey = `pwd_reset:cooldown:${dto.email}`;
    const inCooldown = await this.redis.exists(cooldownKey);
    if (inCooldown) {
      throw new BadRequestException(
        'Please wait before requesting a new verification code.',
      );
    }

    const user = await this.userRepository.findByEmail(dto.email);
    if (!user || !user.ativo) {
      return Response.Ok(
        null,
        'If the email is registered, a verification code has been sent.',
      );
    }

    const code = String(randomInt(100000, 1000000));
    const codeKey = `pwd_reset:code:${dto.email}`;
    const attemptsKey = `pwd_reset:attempts:${dto.email}`;

    await this.redis.set(codeKey, code, 'EX', this.codeTtl);
    await this.redis.del(attemptsKey);
    await this.redis.set(cooldownKey, '1', 'EX', 60);

    const expirationMinutes = Math.round(this.codeTtl / 60);

    await this.emailService.sendMail({
      to: dto.email,
      subject: 'Password Reset Verification Code',
      text: `Your password reset code is: ${code}. This code expires in ${expirationMinutes} minutes.`,
      html: `
        <div style="font-family: sans-serif; line-height: 1.5; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #1a73e8;">Password Reset Request</h2>
          <p>We received a request to reset your password. Use the verification code below to proceed:</p>
          <div style="margin: 24px 0; text-align: center;">
            <span style="display: inline-block; font-size: 32px; font-weight: bold; letter-spacing: 6px; padding: 12px 24px; background: #f1f3f4; border-radius: 8px; color: #202124;">
              ${code}
            </span>
          </div>
          <p style="color: #666; font-size: 14px;">This code will expire in ${expirationMinutes} minutes. If you did not request this, please disregard this email.</p>
        </div>
      `,
    });

    return Response.Ok(
      null,
      'If the email is registered, a verification code has been sent.',
    );
  }

  async verifyResetCode(
    dto: VerifyResetCodeDto,
  ): Promise<Response<VerifyResetCodeResult>> {
    const codeKey = `pwd_reset:code:${dto.email}`;
    const attemptsKey = `pwd_reset:attempts:${dto.email}`;

    const attempts = Number(await this.redis.get(attemptsKey)) || 0;
    if (attempts >= this.maxAttempts) {
      await this.redis.del(codeKey);
      await this.redis.del(attemptsKey);
      throw new BadRequestException(
        'Too many invalid attempts. Please request a new verification code.',
      );
    }

    const storedCode = await this.redis.get(codeKey);
    if (!storedCode) {
      throw new BadRequestException('Invalid or expired verification code.');
    }

    if (storedCode !== dto.code) {
      await this.redis.incr(attemptsKey);
      throw new BadRequestException('Invalid or expired verification code.');
    }

    await this.redis.del(codeKey);
    await this.redis.del(attemptsKey);

    const resetToken = randomUUID();
    const tokenKey = `pwd_reset:token:${resetToken}`;
    await this.redis.set(tokenKey, dto.email, 'EX', this.tokenTtl);

    return Response.Ok({ resetToken }, 'Code verified successfully.');
  }

  async resetPassword(dto: ResetPasswordDto): Promise<Response<null>> {
    const tokenKey = `pwd_reset:token:${dto.resetToken}`;
    const email =
      typeof this.redis.getdel === 'function'
        ? await this.redis.getdel(tokenKey)
        : await (async () => {
            const stored = await this.redis.get(tokenKey);
            if (stored) await this.redis.del(tokenKey);
            return stored;
          })();

    if (!email) {
      throw new BadRequestException('Invalid or expired reset token.');
    }

    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const salt = await genSalt();
    const senhaHash = await hash(dto.newPassword, salt);

    await this.userRepository.updatePassword(user.id, senhaHash, salt);

    return Response.Ok(null, 'Password updated successfully.');
  }
}
