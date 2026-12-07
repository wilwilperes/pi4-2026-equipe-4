import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Job } from 'bullmq';
import nodemailer, { type Transporter } from 'nodemailer';
import type { EmailJobData } from '../interfaces/email-job.interface.js';
import {
  DENTIST_REPORT_SERVICE_TOKEN,
  type IDentistReportService,
} from '../interfaces/dentist-report.interface.js';
import { renderAdminFailureNotificationHtml } from '../templates/dentist-report.template.js';

@Processor('email')
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);
  private readonly transporter: Transporter;
  private readonly defaultFrom: string;
  private readonly adminEmail: string;

  constructor(
    private readonly configService: ConfigService,
    @Inject(DENTIST_REPORT_SERVICE_TOKEN)
    private readonly dentistReportService: IDentistReportService,
  ) {
    super();

    const host = this.configService.get<string>('SMTP_HOST', 'localhost');
    const port = Number(this.configService.get<string>('SMTP_PORT', '587'));
    const secure =
      this.configService.get<string>('SMTP_SECURE', 'false') === 'true';
    const user = this.configService.get<string>('SMTP_USER', '');
    const pass = this.configService.get<string>('SMTP_PASS', '');

    this.defaultFrom = this.configService.get<string>(
      'SMTP_FROM',
      'noreply@integrare.com.br',
    );

    this.adminEmail = this.configService.get<string>('SMTP_FROM', 'noreply@integrare.com.br');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: user && pass ? { user, pass } : undefined,
    });
  }

  async process(job: Job<EmailJobData>): Promise<void> {
    if (job.name === 'dispatch-automatic-dentist-reports') {
      this.logger.log('[RF010] Executando disparo automático mensal de relatórios de dentistas...');
      try {
        await this.dentistReportService.sendAutomaticMonthlyReports();
      } catch (error) {
        this.logger.error(
          `[RF010] Falha ao processar disparo automático de relatórios: ${error instanceof Error ? error.message : String(error)}`,
        );
        throw error;
      }
      return;
    }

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

  @OnWorkerEvent('failed')
  async onFailed(job: Job<EmailJobData>): Promise<void> {
    if (job.name === 'dispatch-automatic-dentist-reports') return;

    const maxAttempts = job.opts.attempts ?? 3;
    if ((job.attemptsMade ?? 0) < maxAttempts) return;

    const { to, metadata } = job.data;
    const errorMessage = job.failedReason ?? 'Erro desconhecido no SMTP';

    this.logger.error(
      `[RF010-FA02] Todas as ${maxAttempts} tentativas esgotadas para ${to}. Notificando Administrador.`,
    );

    if (metadata?.tipo === 'RELATORIO_DENTISTA') {
      const html = renderAdminFailureNotificationHtml({
        dentistaNome: metadata.profissionalNome ?? to,
        dentistaEmail: to,
        periodo: metadata.periodo ?? { inicio: '-', fim: '-' },
        motivoErro: errorMessage,
        tentativas: maxAttempts,
      });

      try {
        await this.transporter.sendMail({
          from: this.defaultFrom,
          to: this.adminEmail,
          subject: '[ALERTA] Falha no Envio de Relatório ao Dentista - Clínica Integrare',
          text: `Falha ao enviar relatório para ${metadata.profissionalNome ?? to} (${to}). Erro: ${errorMessage}`,
          html,
        });
        this.logger.log(`[RF010-FA02] Alerta de falha enviado ao Administrador (${this.adminEmail}).`);
      } catch (notifyError) {
        this.logger.error(
          `[RF010-FA02] Falha ao enviar alerta ao Administrador: ${notifyError instanceof Error ? notifyError.message : String(notifyError)}`,
        );
      }
    }
  }
}
