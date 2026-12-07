import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  type OnModuleInit,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Funcao, StatusRepasse } from '@prisma/client';
import type { Queue, RepeatOptions } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/services/prisma.service.js';
import { roundCurrency } from '../../commons/currency/round-currency.js';
import { formatDateBr, parseDateBr } from '../../commons/date/date-br.js';
import { Response } from '../../commons/response/response.js';
import { AppointmentResponse } from '../../appointments/DTOs/appointment-response.dto.js';
import {
  APPOINTMENT_REPOSITORY_TOKEN,
  type IAppointmentRepository,
} from '../../appointments/interfaces/appointment.repository.interface.js';
import {
  EMAIL_SERVICE_TOKEN,
  type IEmailService,
} from '../interfaces/email.service.interface.js';
import type { EmailJobData } from '../interfaces/email-job.interface.js';
import type {
  DentistEmailPendencyItem,
  DentistReportSummaryResult,
  SendDentistReportsDto,
} from '../DTOs/send-dentist-reports.dto.js';
import type { IDentistReportService } from '../interfaces/dentist-report.interface.js';
import {
  renderDentistReportHtml,
  renderDentistReportText,
} from '../templates/dentist-report.template.js';

export const ACAO_PENDENCIA_SEM_EMAIL = 'PENDENCIA_DENTISTA_SEM_EMAIL';
export const ACAO_ENVIO_RELATORIO = 'ENVIO_RELATORIO_EMAIL_DENTISTA';
const MOTIVO_SEM_EMAIL = 'Dentista ativo sem e-mail cadastrado';

export function hasValidEmail(email: string | null | undefined): email is string {
  const valor = email?.trim() ?? '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);
}

@Injectable()
export class DentistReportService implements IDentistReportService, OnModuleInit {
  private readonly logger = new Logger(DentistReportService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Inject(APPOINTMENT_REPOSITORY_TOKEN)
    private readonly appointmentRepository: IAppointmentRepository,
    @Inject(EMAIL_SERVICE_TOKEN)
    private readonly emailService: IEmailService,
    @InjectQueue('email')
    private readonly emailQueue: Queue<EmailJobData>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.configureAutomaticScheduler();
  }

  async configureAutomaticScheduler(): Promise<void> {
    try {
      const intervalMs = this.configService.get<string>('DENTIST_REPORT_INTERVAL_MS');
      const cronPattern =
        this.configService.get<string>('DENTIST_REPORT_CRON') || '0 8 1 * *';

      const repeatOpts: RepeatOptions = intervalMs && !Number.isNaN(Number(intervalMs)) && Number(intervalMs) > 0
        ? { every: Number(intervalMs) }
        : { pattern: cronPattern };

      await this.emailQueue.upsertJobScheduler(
        'dispatch-automatic-dentist-reports',
        repeatOpts,
        {
          name: 'dispatch-automatic-dentist-reports',
          data: {} as any,
          opts: { removeOnComplete: true },
        },
      );

      if ('every' in repeatOpts) {
        this.logger.log(
          `[RF010] Agendador automático configurado para executar a cada ${repeatOpts.every} ms (${Number(repeatOpts.every) / 1000}s) via DENTIST_REPORT_INTERVAL_MS`,
        );
      } else {
        this.logger.log(
          `[RF010] Agendador automático configurado com expressão cron: "${repeatOpts.pattern}" via DENTIST_REPORT_CRON`,
        );
      }
    } catch (error) {
      this.logger.error(
        `[RF010] Erro ao configurar agendador automático de relatórios: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async sendManualReports(
    dto: SendDentistReportsDto,
    adminUserId: string,
  ): Promise<Response<DentistReportSummaryResult>> {
    const inicio = parseDateBr(dto.inicio);
    const fimDia = parseDateBr(dto.fim);

    if (!inicio || !fimDia) {
      throw new BadRequestException({
        codigo: 'DATA_INVALIDA',
        mensagem: 'As datas devem ser válidas e estar no formato DD/MM/AAAA.',
      });
    }

    const fim = new Date(
      Date.UTC(fimDia.getUTCFullYear(), fimDia.getUTCMonth(), fimDia.getUTCDate() + 1) - 1,
    );

    if (inicio.getTime() > fim.getTime()) {
      throw new BadRequestException({
        codigo: 'PERIODO_INVALIDO',
        mensagem: 'A data inicial deve ser anterior ou igual à data final.',
      });
    }

    const summary = await this.dispatchReportsForPeriod({
      inicio,
      fim,
      inicioStr: dto.inicio,
      fimStr: dto.fim,
      adminUserId,
      profissionalIds: [
        ...new Set([
          ...(dto.profissionalIds ?? []),
          ...(dto.profissionalId ? [dto.profissionalId] : []),
        ]),
      ],
    });

    return Response.Ok(summary, 'Relatórios de dentistas processados com sucesso.');
  }

  async sendAutomaticMonthlyReports(): Promise<DentistReportSummaryResult> {
    const now = new Date();
    const inicio = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0),
    );
    const fim = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999),
    );

    const inicioStr = formatDateBr(inicio);
    const fimStr = formatDateBr(fim);

    const admin = await this.prisma.usuario.findFirst({
      where: { funcoes: { has: Funcao.ADMIN }, ativo: true },
    });
    const adminUserId = admin?.id ?? '000000000000000000000000';

    this.logger.log(
      `[RF010] Iniciando envio automático mensal de relatórios para o período ${inicioStr} a ${fimStr}`,
    );

    return this.dispatchReportsForPeriod({
      inicio,
      fim,
      inicioStr,
      fimStr,
      adminUserId,
      isAutomatic: true,
    });
  }

  private async dispatchReportsForPeriod(params: {
    inicio: Date;
    fim: Date;
    inicioStr: string;
    fimStr: string;
    adminUserId: string;
    profissionalIds?: string[];
    isAutomatic?: boolean;
  }): Promise<DentistReportSummaryResult> {
    const { inicio, fim, inicioStr, fimStr, adminUserId } = params;
    const profissionalIds = params.profissionalIds ?? [];

    const profissionais = await this.prisma.profissional.findMany({
      where: profissionalIds.length > 0 ? { id: { in: profissionalIds } } : {},
      orderBy: { nome: 'asc' },
    });

    const summary: DentistReportSummaryResult = {
      periodo: { inicio: inicioStr, fim: fimStr },
      totalProfissionaisAvaliados: profissionais.length,
      enviadosComSucesso: 0,
      ignoradosSemServicos: 0,
      ignoradosInativos: 0,
      enviados: [],
      pendenciasSemEmail: [],
    };

    for (const p of profissionais) {
      if (!p.ativo) {
        summary.ignoradosInativos++;
        continue;
      }

      if (!hasValidEmail(p.email)) {
        const registradoEm = new Date();
        summary.pendenciasSemEmail.push({
          profissionalId: p.id,
          nome: p.nome,
          motivo: MOTIVO_SEM_EMAIL,
          registradoEm: registradoEm.toISOString(),
        });

        await this.prisma.logAuditoria.create({
          data: {
            usuarioId: adminUserId,
            acao: ACAO_PENDENCIA_SEM_EMAIL,
            registroTipo: 'PROFISSIONAL',
            registroId: p.id,
            detalhes: JSON.stringify({
              profissionalNome: p.nome,
              motivo: 'Dentista sem e-mail cadastrado para envio de relatório',
              periodo: { inicio: inicioStr, fim: fimStr },
              automatico: Boolean(params.isAutomatic),
            }),
            criadoEm: registradoEm,
          },
        });

        this.logger.warn(
          `[RF010] Pendência registrada: Dentista ${p.nome} (${p.id}) não possui e-mail cadastrado.`,
        );
        continue;
      }

      const records = await this.appointmentRepository.findMany({
        profissionalId: p.id,
        inicio,
        fim,
      });

      if (records.length === 0) {
        summary.ignoradosSemServicos++;
        continue;
      }

      const servicos = records.map((record) =>
        AppointmentResponse.fromAppointment(record, p.nome),
      );

      let totalLiquido = 0;
      let totalProfissional = 0;
      let totalPago = 0;
      let totalPendente = 0;

      for (const s of servicos) {
        totalLiquido += s.valorLiquido;

        if (s.statusRepasse !== StatusRepasse.ESTORNADO) {
          totalProfissional += s.valorProfissional;

          if (s.statusRepasse === StatusRepasse.PAGO) {
            totalPago += s.valorProfissional;
          } else if (s.statusRepasse === StatusRepasse.PENDENTE) {
            totalPendente += s.valorProfissional;
          }
        }
      }

      const totais = {
        totalAtendimentos: servicos.length,
        totalLiquido: roundCurrency(totalLiquido),
        totalProfissional: roundCurrency(totalProfissional),
        totalPago: roundCurrency(totalPago),
        totalPendente: roundCurrency(totalPendente),
      };

      const html = renderDentistReportHtml({
        dentista: { nome: p.nome, cro: p.cro },
        periodo: { inicio: inicioStr, fim: fimStr },
        totais,
        servicos,
      });

      const text = renderDentistReportText({
        dentista: { nome: p.nome, cro: p.cro },
        periodo: { inicio: inicioStr, fim: fimStr },
        totais,
        servicos,
      });

      const destinatario = p.email.trim();

      await this.emailService.sendMail({
        to: destinatario,
        subject: `Relatório Financeiro de Atendimentos (${inicioStr} a ${fimStr}) - Clínica Integrare`,
        html,
        text,
        metadata: {
          tipo: 'RELATORIO_DENTISTA',
          profissionalId: p.id,
          profissionalNome: p.nome,
          periodo: { inicio: inicioStr, fim: fimStr },
          adminUserId,
        },
      });

      const enviadoEm = new Date();

      await this.prisma.logAuditoria.create({
        data: {
          usuarioId: adminUserId,
          acao: ACAO_ENVIO_RELATORIO,
          registroTipo: 'PROFISSIONAL',
          registroId: p.id,
          detalhes: JSON.stringify({
            destinatario,
            dataEnvio: enviadoEm.toISOString(),
            profissionalNome: p.nome,
            periodo: { inicio: inicioStr, fim: fimStr },
            quantidadeServicos: servicos.length,
            totalProfissional: totais.totalProfissional,
            totalPago: totais.totalPago,
            totalPendente: totais.totalPendente,
            automatico: Boolean(params.isAutomatic),
          }),
          criadoEm: enviadoEm,
        },
      });

      summary.enviados.push({
        profissionalId: p.id,
        nome: p.nome,
        destinatario,
        enviadoEm: enviadoEm.toISOString(),
      });
      summary.enviadosComSucesso++;
    }

    return summary;
  }

  async listEmailPendencies(): Promise<Response<DentistEmailPendencyItem[]>> {
    const ativos = await this.prisma.profissional.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' },
    });

    const semEmail = ativos.filter((p) => !hasValidEmail(p.email));

    if (semEmail.length === 0) {
      return Response.Ok([], 'Nenhuma pendência de e-mail encontrada.');
    }

    const logs = await this.prisma.logAuditoria.findMany({
      where: {
        acao: ACAO_PENDENCIA_SEM_EMAIL,
        registroId: { in: semEmail.map((p) => p.id) },
      },
      orderBy: { criadoEm: 'desc' },
    });

    const ultimaPorProfissional = new Map<string, Date>();
    for (const log of logs) {
      if (log.registroId && !ultimaPorProfissional.has(log.registroId)) {
        ultimaPorProfissional.set(log.registroId, log.criadoEm);
      }
    }

    const pendencias = semEmail.map((p) => ({
      profissionalId: p.id,
      nome: p.nome,
      cro: p.cro,
      motivo: MOTIVO_SEM_EMAIL,
      ultimaPendenciaEm: ultimaPorProfissional.get(p.id)?.toISOString() ?? null,
    }));

    return Response.Ok(pendencias, 'Pendências de e-mail dos dentistas ativos.');
  }
}
