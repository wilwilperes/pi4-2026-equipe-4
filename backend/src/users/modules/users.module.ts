import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PrismaModule } from '../../prisma/modules/prisma.module.js';
import { EmailModule } from '../../email/modules/email.module.js';
import { AdminController } from '../controllers/admin.controller.js';
import { AuthController } from '../controllers/auth.controller.js';
import { LoginController } from '../controllers/login.controller.js';
import { LogoutController } from '../controllers/logout.controller.js';
import { PasswordResetController } from '../controllers/password-reset.controller.js';
import { JwtStrategy } from '../strategies/jwt.strategy.js';
import { UserRepository } from '../repositories/user.repository.js';
import { ADMIN_SERVICE_TOKEN } from '../interfaces/admin.service.interface.js';
import { AUTH_SERVICE_TOKEN } from '../interfaces/auth.service.interface.js';
import { LOGIN_SERVICE_TOKEN } from '../interfaces/login.service.interface.js';
import { LOGOUT_SERVICE_TOKEN } from '../interfaces/logout.service.interface.js';
import { PASSWORD_RESET_SERVICE_TOKEN } from '../interfaces/password-reset.service.interface.js';
import { TOKEN_BLACKLIST_TOKEN } from '../interfaces/token-blacklist.interface.js';
import { USER_REPOSITORY_TOKEN } from '../interfaces/user.repository.interface.js';
import { AdminService } from '../services/admin.service.js';
import { AuthService } from '../services/auth.service.js';
import { LoginService } from '../services/login.service.js';
import { LogoutService } from '../services/logout.service.js';
import { PasswordResetService } from '../services/password-reset.service.js';
import { TokenBlacklistService } from '../services/token-blacklist.service.js';

@Module({
  imports: [
    PrismaModule,
    EmailModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: Number(
            configService.get<string>('JWT_EXPIRES_IN', '3600'),
          ),
        },
      }),
    }),
  ],
  controllers: [
    LoginController,
    AuthController,
    LogoutController,
    AdminController,
    PasswordResetController,
  ],
  providers: [
    { provide: LOGIN_SERVICE_TOKEN, useClass: LoginService },
    { provide: AUTH_SERVICE_TOKEN, useClass: AuthService },
    { provide: LOGOUT_SERVICE_TOKEN, useClass: LogoutService },
    { provide: ADMIN_SERVICE_TOKEN, useClass: AdminService },
    {
      provide: PASSWORD_RESET_SERVICE_TOKEN,
      useClass: PasswordResetService,
    },
    { provide: TOKEN_BLACKLIST_TOKEN, useClass: TokenBlacklistService },
    { provide: USER_REPOSITORY_TOKEN, useClass: UserRepository },
    JwtStrategy,
  ],
  exports: [
    LOGIN_SERVICE_TOKEN,
    AUTH_SERVICE_TOKEN,
    ADMIN_SERVICE_TOKEN,
    PASSWORD_RESET_SERVICE_TOKEN,
    USER_REPOSITORY_TOKEN,
    JwtModule,
    PassportModule,
    JwtStrategy,
  ],
})
export class UsersModule {}
