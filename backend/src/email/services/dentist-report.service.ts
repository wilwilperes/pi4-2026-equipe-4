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
  DentistReportSummaryResult,
  SendDentistReportsDto,
} from '../DTOs/send-dentist-reports.dto.js';
import type { IDentistReportService } from '../interfaces/dentist-report.interface.js';
import {
  renderDentistReportHtml,
  renderDentistReportText,
} from '../templates/dentist-report.template.js';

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

      // upsertJobScheduler garante idempotência — substitui o job se já existir com o mesmo ID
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
      profissionalId: dto.profissionalId,
    });

    return Response.Ok(summary, 'Relatórios de dentistas processados com sucesso.');
  }

  async sendAutomaticMonthlyReports(): Promise<DentistReportSummaryResult> {
    const now = new Date();
    // 1º dia do mês anterior
    const inicio = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0),
    );
    // Último dia do mês anterior (dia 0 do mês atual = último do mês anterior)
    const fim = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999),
    );

    const inicioStr = formatDateBr(inicio);
    const fimStr = formatDateBr(fim);

    const admin = await this.prisma.usuario.findFirst({
      where: { funcao: Funcao.ADMIN, ativo: true },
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
    profissionalId?: string;
    isAutomatic?: boolean;
  }): Promise<DentistReportSummaryResult> {
    const { inicio, fim, inicioStr, fimStr, adminUserId, profissionalId } = params;

    const profissionais = await this.prisma.profissional.findMany({
      where: {
        ...(profissionalId ? { id: profissionalId } : {}),
      },
    });

    const summary: DentistReportSummaryResult = {
      periodo: { inicio: inicioStr, fim: fimStr },
      totalProfissionaisAvaliados: profissionais.length,
      enviadosComSucesso: 0,
      ignoradosSemServicos: 0,
      ignoradosInativos: 0,
      pendenciasSemEmail: [],
    };

    for (const p of profissionais) {
      // FA04: Dentista inativo não recebe relatório
      if (!p.ativo) {
        summary.ignoradosInativos++;
        continue;
      }

      // FA01: Dentista sem e-mail cadastrado
      if (!p.email || !p.email.includes('@')) {
        summary.pendenciasSemEmail.push({
          profissionalId: p.id,
          nome: p.nome,
          motivo: 'Dentista ativo sem e-mail cadastrado',
        });

        await this.prisma.logAuditoria.create({
          data: {
            usuarioId: adminUserId,
            acao: 'PENDENCIA_DENTISTA_SEM_EMAIL',
            registroTipo: 'PROFISSIONAL',
            registroId: p.id,
            detalhes: JSON.stringify({
              profissionalNome: p.nome,
              motivo: 'Dentista sem e-mail cadastrado para envio de relatório',
              periodo: { inicio: inicioStr, fim: fimStr },
            }),
            criadoEm: new Date(),
          },
        });

        this.logger.warn(
          `[RF010] Pendência registrada: Dentista ${p.nome} (${p.id}) não possui e-mail cadastrado.`,
        );
        continue;
      }

      // Consulta serviços do dentista no período (reuso RF008 / RF009)
      const records = await this.appointmentRepository.findMany({
        profissionalId: p.id,
        inicio,
        fim,
      });

      // FA03: Dentista sem serviços no período não recebe relatório
      if (records.length === 0) {
        summary.ignoradosSemServicos++;
        continue;
      }

      // Consolidação de valores daquele dentista (reuso RF009 / RN04)
      const servicos = records.map((record) =>
        AppointmentResponse.fromAppointment(record, p.nome),
      );

      let totalLiquido = 0;
      let totalProfissional = 0;
      let totalPago = 0;
      let totalPendente = 0;

      for (const s of servicos) {
        totalLiquido += s.valorLiquido;

        // Repasses estornados não compõem os totais destinados ao dentista (RN04)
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

      await this.emailService.sendMail({
        to: p.email,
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

      // Cenário 7: Auditoria do envio (data e destinatário registrados)
      await this.prisma.logAuditoria.create({
        data: {
          usuarioId: adminUserId,
          acao: 'ENVIO_RELATORIO_EMAIL_DENTISTA',
          registroTipo: 'PROFISSIONAL',
          registroId: p.id,
          detalhes: JSON.stringify({
            destinatario: p.email,
            profissionalNome: p.nome,
            periodo: { inicio: inicioStr, fim: fimStr },
            quantidadeServicos: servicos.length,
            totalProfissional: totais.totalProfissional,
            totalPago: totais.totalPago,
            totalPendente: totais.totalPendente,
            automatico: Boolean(params.isAutomatic),
          }),
          criadoEm: new Date(),
        },
      });

      summary.enviadosComSucesso++;
    }

    return summary;
  }
}
