import { ConfigService } from '@nestjs/config';
import type { Job } from 'bullmq';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { IDentistReportService } from '../interfaces/dentist-report.interface.js';
import type { EmailJobData } from '../interfaces/email-job.interface.js';
import { EmailProcessor } from './email.processor.js';

describe('EmailProcessor', () => {
  let dentistReportService: IDentistReportService;
  const originalFetch = globalThis.fetch;

  function createProcessor(env: Record<string, string>) {
    const configService = {
      get: vi.fn((key: string, defaultValue?: string) => env[key] ?? defaultValue),
    } as unknown as ConfigService;

    return new EmailProcessor(configService, dentistReportService);
  }

  beforeEach(() => {
    dentistReportService = {
      sendReports: vi.fn(),
      sendAutomaticMonthlyReports: vi.fn(),
      listEmailPendencies: vi.fn(),
    };
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('deve enviar e-mail via API HTTPS da Brevo com sender parseado', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      text: vi.fn(),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const processor = createProcessor({
      BREVO_API_KEY: 'xkeysib-teste',
      SMTP_FROM: 'Clínica Integrare <contato@integrare.com>',
    });

    const job = {
      id: '101',
      name: 'send-email',
      data: {
        to: 'dentista@integrare.com',
        subject: 'Relatório Mensal',
        text: 'Conteúdo em texto',
        html: '<p>Conteúdo HTML</p>',
      },
    } as Job<EmailJobData>;

    await processor.process(job);

    expect(fetchMock).toHaveBeenCalledWith('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': 'xkeysib-teste',
      },
      body: JSON.stringify({
        sender: { name: 'Clínica Integrare', email: 'contato@integrare.com' },
        to: [{ email: 'dentista@integrare.com' }],
        subject: 'Relatório Mensal',
        htmlContent: '<p>Conteúdo HTML</p>',
        textContent: 'Conteúdo em texto',
      }),
    });
  });

  it('deve falhar explicitamente quando BREVO_API_KEY não estiver configurada', async () => {
    const processor = createProcessor({
      BREVO_API_KEY: '',
      SMTP_FROM: 'noreply@integrare.com.br',
    });

    const job = {
      id: '102',
      name: 'send-email',
      data: {
        to: 'dentista@integrare.com',
        subject: 'Teste',
        text: 'Olá',
      },
    } as Job<EmailJobData>;

    await expect(processor.process(job)).rejects.toThrow(
      'BREVO_API_KEY não configurada no ambiente.',
    );
  });

  it('deve propagar erro quando a API da Brevo retornar falha HTTP', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: vi.fn().mockResolvedValue('{"message":"Invalid API key"}'),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const processor = createProcessor({
      BREVO_API_KEY: 'chave-invalida',
      SMTP_FROM: 'noreply@integrare.com.br',
    });

    const job = {
      id: '103',
      name: 'send-email',
      data: {
        to: 'dentista@integrare.com',
        subject: 'Teste',
        text: 'Olá',
      },
    } as Job<EmailJobData>;

    await expect(processor.process(job)).rejects.toThrow(
      'Falha na API Brevo (401): {"message":"Invalid API key"}',
    );
  });
});
