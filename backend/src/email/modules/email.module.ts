import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { AppointmentRepository } from '../../appointments/repositories/appointment.repository.js';
import { APPOINTMENT_REPOSITORY_TOKEN } from '../../appointments/interfaces/appointment.repository.interface.js';
import { PrismaModule } from '../../prisma/modules/prisma.module.js';
import { DentistReportController } from '../controllers/dentist-report.controller.js';
import { EmailController } from '../controllers/email.controller.js';
import { DENTIST_REPORT_SERVICE_TOKEN } from '../interfaces/dentist-report.interface.js';
import { EMAIL_SERVICE_TOKEN } from '../interfaces/email.service.interface.js';
import { EmailProcessor } from '../processors/email.processor.js';
import { DentistReportService } from '../services/dentist-report.service.js';
import { EmailService } from '../services/email.service.js';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    BullModule.registerQueue({
      name: 'email',
    }),
  ],
  controllers: [EmailController, DentistReportController],
  providers: [
    {
      provide: EMAIL_SERVICE_TOKEN,
      useClass: EmailService,
    },
    {
      provide: DENTIST_REPORT_SERVICE_TOKEN,
      useClass: DentistReportService,
    },
    {
      provide: APPOINTMENT_REPOSITORY_TOKEN,
      useClass: AppointmentRepository,
    },
    EmailProcessor,
  ],
  exports: [EMAIL_SERVICE_TOKEN, DENTIST_REPORT_SERVICE_TOKEN, BullModule],
})
export class EmailModule {}
