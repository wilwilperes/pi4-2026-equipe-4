import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Job } from 'bullmq';
/*
 * IMPORTANTE — Por que o transporte SMTP via Nodemailer foi comentado e substituído pela API HTTP (Brevo):
 *
 * No deploy em produção (Render Free Tier), o tráfego de saída pelas portas SMTP (25, 465 e 587)
 * é bloqueado pela plataforma para prevenção de spam, fazendo com que tentativas via `smtp.gmail.com:587`
 * falhem com "Connection timeout" (ETIMEDOUT).
 *
 * Para manter o envio de e-mails funcional no plano gratuito do Render sem alterar a infraestrutura
 * de filas (BullMQ + Redis), o disparo foi migrado para a API HTTPS da Brevo (porta 443, liberada no Render).
 * Caso o serviço passe a rodar em um servidor/plano com portas SMTP liberadas, basta descomentar
 * a implementação Nodemailer abaixo.
 */
// import nodemailer, { type Transporter } from 'nodemailer';
import type { EmailJobData } from '../interfaces/email-job.interface.js';
import {
  DENTIST_REPORT_SERVICE_TOKEN,
  type IDentistReportService,
} from '../interfaces/dentist-report.interface.js';
import { renderAdminFailureNotificationHtml } from '../templates/dentist-report.template.js';

const BREVO_SEND_EMAIL_URL = 'https://api.brevo.com/v3/smtp/email';

interface BrevoAddress {
  email: string;
  name?: string;
}

function parseSender(rawFrom: string): BrevoAddress {
  const match = /^(.+?)\s*<([^>]+)>$/.exec(rawFrom.trim());
  if (match) {
    const name = match[1].replace(/^["']|["']$/g, '').trim();
    const email = match[2].trim();
    return name ? { name, email } : { email };
  }
  return { name: 'Clínica Integrare', email: rawFrom.trim() };
}

function parseRecipients(rawTo: string): BrevoAddress[] {
  return rawTo
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((email) => ({ email }));
}

@Processor('email')
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);
  // private readonly transporter: Transporter;
  private readonly brevoApiKey: string;
  private readonly defaultFrom: string;
  private readonly adminEmail: string;

  constructor(
    private readonly configService: ConfigService,
    @Inject(DENTIST_REPORT_SERVICE_TOKEN)
    private readonly dentistReportService: IDentistReportService,
  ) {
    super();

    this.brevoApiKey = this.configService.get<string>('BREVO_API_KEY', '').trim();

    this.defaultFrom = this.configService.get<string>(
      'SMTP_FROM',
      'noreply@integrare.com.br',
    );

    this.adminEmail = this.configService.get<string>('SMTP_FROM', 'noreply@integrare.com.br');

    /*
     * Implementação original via SMTP (Nodemailer): comentada porque o Render Free Tier
     * bloqueia portas SMTP de saída (25, 465 e 587), causando ETIMEDOUT no deploy.
     *
     * const host = this.configService.get<string>('SMTP_HOST', 'localhost');
     * const port = Number(this.configService.get<string>('SMTP_PORT', '587'));
     * const secure =
     *   this.configService.get<string>('SMTP_SECURE', 'false') === 'true';
     * const user = this.configService.get<string>('SMTP_USER', '');
     * const pass = this.configService.get<string>('SMTP_PASS', '');
     *
     * this.transporter = nodemailer.createTransport({
     *   host,
     *   port,
     *   secure,
     *   auth: user && pass ? { user, pass } : undefined,
     * });
     */
  }

  private async sendViaBrevo(params: {
    from: string;
    to: string;
    subject: string;
    text?: string;
    html?: string;
  }): Promise<void> {
    if (!this.brevoApiKey) {
      throw new Error('BREVO_API_KEY não configurada no ambiente.');
    }

    const sender = parseSender(params.from);
    const to = parseRecipients(params.to);

    const response = await fetch(BREVO_SEND_EMAIL_URL, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': this.brevoApiKey,
      },
      body: JSON.stringify({
        sender,
        to,
        subject: params.subject,
        ...(params.html ? { htmlContent: params.html } : {}),
        ...(params.text ? { textContent: params.text } : {}),
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      throw new Error(
        `Falha na API Brevo (${response.status}): ${errorBody || response.statusText}`,
      );
    }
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
      await this.sendViaBrevo({
        from: from || this.defaultFrom,
        to,
        subject,
        text,
        html,
      });

      /*
       * Disparo original via Nodemailer SMTP (comentado pelo bloqueio de portas SMTP no Render Free):
       * await this.transporter.sendMail({
       *   from: from || this.defaultFrom,
       *   to,
       *   subject,
       *   text,
       *   html,
       * });
       */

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
    const errorMessage = job.failedReason ?? 'Erro desconhecido no envio de e-mail';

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
        await this.sendViaBrevo({
          from: this.defaultFrom,
          to: this.adminEmail,
          subject: '[ALERTA] Falha no Envio de Relatório ao Dentista - Clínica Integrare',
          text: `Falha ao enviar relatório para ${metadata.profissionalNome ?? to} (${to}). Erro: ${errorMessage}`,
          html,
        });

        /*
         * Alerta original via Nodemailer SMTP (comentado pelo bloqueio de portas SMTP no Render Free):
         * await this.transporter.sendMail({
         *   from: this.defaultFrom,
         *   to: this.adminEmail,
         *   subject: '[ALERTA] Falha no Envio de Relatório ao Dentista - Clínica Integrare',
         *   text: `Falha ao enviar relatório para ${metadata.profissionalNome ?? to} (${to}). Erro: ${errorMessage}`,
         *   html,
         * });
         */
        this.logger.log(`[RF010-FA02] Alerta de falha enviado ao Administrador (${this.adminEmail}).`);
      } catch (notifyError) {
        this.logger.error(
          `[RF010-FA02] Falha ao enviar alerta ao Administrador: ${notifyError instanceof Error ? notifyError.message : String(notifyError)}`,
        );
      }
    }
  }
}
