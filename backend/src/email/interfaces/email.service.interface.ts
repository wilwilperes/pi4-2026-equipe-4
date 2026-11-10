import type { SendEmailDto } from '../DTOs/send-email.dto.js';

export const EMAIL_SERVICE_TOKEN = Symbol('IEmailService');

export interface EmailDispatchResult {
  jobId: string;
}

export interface IEmailService {
  sendMail(dto: SendEmailDto): Promise<EmailDispatchResult>;
  sendTestMail(to: string): Promise<EmailDispatchResult>;
}
