import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/modules/prisma.module.js';
import { RedisModule } from './commons/redis/modules/redis.module.js';
import { BullmqModule } from './commons/bullmq/modules/bullmq.module.js';
import { UsersModule } from './users/modules/users.module.js';
import { ProceduresModule } from './procedures/modules/procedures.module.js';
import { ProfessionalsModule } from './professionals/modules/professionals.module.js';
import { PatientsModule } from './patients/modules/patients.module.js';
import { AppointmentsModule } from './appointments/modules/appointments.module.js';
import { FinanceModule } from './finance/modules/finance.module.js';
import { EmailModule } from './email/modules/email.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    RedisModule,
    BullmqModule,
    UsersModule,
    ProceduresModule,
    ProfessionalsModule,
    PatientsModule,
    AppointmentsModule,
    FinanceModule,
    EmailModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
