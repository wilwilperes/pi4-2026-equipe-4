import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Job } from 'bullmq';
import nodemailer, { type Transporter } from 'nodemailer';
import type { EmailJobData } from '../interfaces/email-job.interface.js';

@Processor('email')
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);
  private readonly transporter: Transporter;
  private readonly defaultFrom: string;

  constructor(private readonly configService: ConfigService) {
    super();

    const host = this.configService.get<string>('SMTP_HOST', 'localhost');
    const port = Number(this.configService.get<string>('SMTP_PORT', '587'));
    const secure =
      this.configService.get<string>('SMTP_SECURE', 'false') === 'true';
    const user = this.configService.get<string>('SMTP_USER', '');
    const pass = this.configService.get<string>('SMTP_PASS', '');

    this.defaultFrom = this.configService.get<string>(
      'SMTP_FROM',
      'noreply@example.com',
    );

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
    });
  }

  async process(job: Job<EmailJobData>): Promise<void> {
    const { to, subject, text, html, from } = job.data;

    try {
      await this.transporter.sendMail({
        from: from || this.defaultFrom,
        to,
        subject,
        text,
        html,
      });

      this.logger.log(`Email successfully dispatched to ${to} (Job ID: ${job.id})`);
    } catch (error) {
      this.logger.error(
        `Failed to send email to ${to} (Job ID: ${job.id}): ${error instanceof Error ? error.message : String(error)}`,
      );
      throw error;
    }
  }
}
