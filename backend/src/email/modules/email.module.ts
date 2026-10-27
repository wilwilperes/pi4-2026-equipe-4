import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmailController } from '../controllers/email.controller.js';
import { EMAIL_SERVICE_TOKEN } from '../interfaces/email.service.interface.js';
import { EmailProcessor } from '../processors/email.processor.js';
import { EmailService } from '../services/email.service.js';

@Module({
  imports: [
    ConfigModule,
    BullModule.registerQueue({
      name: 'email',
    }),
  ],
  controllers: [EmailController],
  providers: [
    {
      provide: EMAIL_SERVICE_TOKEN,
      useClass: EmailService,
    },
    EmailProcessor,
  ],
  exports: [EMAIL_SERVICE_TOKEN, BullModule],
})
export class EmailModule {}
