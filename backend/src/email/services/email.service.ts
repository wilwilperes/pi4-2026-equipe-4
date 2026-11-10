import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { SendEmailDto } from '../DTOs/send-email.dto.js';
import type { EmailJobData } from '../interfaces/email-job.interface.js';
import type {
  EmailDispatchResult,
  IEmailService,
} from '../interfaces/email.service.interface.js';

@Injectable()
export class EmailService implements IEmailService {
  constructor(
    @InjectQueue('email')
    private readonly emailQueue: Queue<EmailJobData>,
  ) {}

  async sendMail(dto: SendEmailDto): Promise<EmailDispatchResult> {
    const job = await this.emailQueue.add('send-email', dto, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 5000,
      },
      removeOnComplete: true,
      removeOnFail: false,
    });

    return { jobId: String(job.id) };
  }

  async sendTestMail(to: string): Promise<EmailDispatchResult> {
    const timestamp = new Date().toISOString();
    return this.sendMail({
      to,
      subject: 'Test Email - SMTP & Queue Verification',
      text: `This is an automated test email dispatched at ${timestamp}. The email service and BullMQ queue are functioning as expected.`,
      html: `
        <div style="font-family: sans-serif; line-height: 1.5; color: #333;">
          <h2 style="color: #1a73e8;">Email Service Operational</h2>
          <p>This is an automated test email sent to verify the SMTP configuration and BullMQ background queue.</p>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 16px 0;" />
          <p><strong>Dispatched at:</strong> ${timestamp}</p>
          <p><strong>Status:</strong> Active</p>
        </div>
      `,
    });
  }
}
