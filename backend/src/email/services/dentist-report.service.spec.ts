import { BadRequestException } from '@nestjs/common';
import { Funcao, StatusRepasse } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { IAppointmentRepository } from '../../appointments/interfaces/appointment.repository.interface.js';
import type { IEmailService } from '../interfaces/email.service.interface.js';
import { DentistReportService } from './dentist-report.service.js';

const mockProfissional = (overrides: Partial<any> = {}) => ({
  id: overrides.id ?? '507f1f77bcf86cd799439012',
  nome: overrides.nome ?? 'Dr. João Souza',
  email: overrides.email ?? 'joao@example.com',
  cro: overrides.cro ?? 'CRO-SP 12345',
  ativo: overrides.ativo ?? true,
});

const mockServiceRecord = (overrides: Partial<any> = {}) => ({
  id: overrides.id ?? '507f1f77bcf86cd799439099',
  dataAtendimento: overrides.dataAtendimento ?? new Date(Date.UTC(2026, 8, 15)),
  profissionalId: overrides.profissionalId ?? '507f1f77bcf86cd799439012',
  procedimentoId: '507f1f77bcf86cd799439013',
  procedimentoSnapshot: { nome: 'Procedimento Teste' },
  atendenteId: '507f1f77bcf86cd799439010',
  pacienteId: '507f1f77bcf86cd799439011',
  pacienteSnapshot: { nome: 'Paciente Teste', cpf: '12345678900', tipo: 'PARTICULAR' as const },
  pagamento: {
    forma: 'PIX' as const,
    valorBruto: overrides.valorBruto ?? 200,
    taxaDesconto: 0,
  },
  regraAplicada: {
    usouInsumosClinica: false,
    porcentagemProfissional: 60,
  },
  financeiroCalculado: {
    valorProfissional: overrides.valorProfissional ?? 120,
    valorClinica: overrides.valorClinica ?? 80,
  },
  statusRepasse: overrides.statusRepasse ?? StatusRepasse.PENDENTE,
  dataRepasse: overrides.dataRepasse ?? null,
  cancelado: false,
  criadoEm: new Date(),
  profissional: {
    id: overrides.profissionalId ?? '507f1f77bcf86cd799439012',
    nome: overrides.profissionalNome ?? 'Dr. João Souza',
  },
  procedimentoRef: {
    id: '507f1f77bcf86cd799439013',
    nome: 'Procedimento Teste',
  },
});

function buildService({
  profissionais = [mockProfissional()],
  records = [mockServiceRecord()],
  sendMailImpl = vi.fn().mockResolvedValue(undefined),
  logCreate = vi.fn().mockResolvedValue({}),
  logFindMany = vi.fn().mockResolvedValue([]),
  adminUser = { id: 'admin-id-001', funcoes: [Funcao.ADMIN], ativo: true },
}: {
  profissionais?: any[];
  records?: any[];
  sendMailImpl?: ReturnType<typeof vi.fn>;
  logCreate?: ReturnType<typeof vi.fn>;
  logFindMany?: ReturnType<typeof vi.fn>;
  adminUser?: any;
} = {}) {
  const prisma = {
    profissional: {
      findMany: vi.fn().mockResolvedValue(profissionais),
    },
    logAuditoria: {
      create: logCreate,
      findMany: logFindMany,
    },
    usuario: {
      findFirst: vi.fn().mockResolvedValue(adminUser),
    },
  } as unknown as any;

  const appointmentRepository: Partial<IAppointmentRepository> = {
    findMany: vi.fn().mockResolvedValue(records),
  };

  const emailService: Partial<IEmailService> = {
    sendMail: sendMailImpl,
  };

  const emailQueue = {
    getRepeatableJobs: vi.fn().mockResolvedValue([]),
    removeRepeatableByKey: vi.fn().mockResolvedValue(undefined),
    add: vi.fn().mockResolvedValue(undefined),
    upsertJobScheduler: vi.fn().mockResolvedValue(undefined),
  } as unknown as any;

  const configService = {
    get: vi.fn((key: string) => {
      if (key === 'DENTIST_REPORT_CRON') return '0 8 1 * *';
      if (key === 'DENTIST_REPORT_INTERVAL_MS') return '';
      return undefined;
    }),
  } as unknown as any;

  const service = new DentistReportService(
    prisma,
    configService,
    appointmentRepository as IAppointmentRepository,
    emailService as IEmailService,
    emailQueue,
  );

  return { service, prisma, appointmentRepository, emailService, emailQueue };
}

describe('DentistReportService — RF010', () => {
  describe('Cenário 1 — Relatório enviado com sucesso', () => {
    it('envia o e-mail ao dentista e registra auditoria quando há serviços no período', async () => {
      const sendMailImpl = vi.fn().mockResolvedValue(undefined);
      const logCreate = vi.fn().mockResolvedValue({});

      const { service } = buildService({
        profissionais: [mockProfissional()],
        records: [mockServiceRecord({ statusRepasse: StatusRepasse.PENDENTE })],
        sendMailImpl,
        logCreate,
      });

      const result = await service.sendManualReports(
        { inicio: '01/09/2026', fim: '30/09/2026' },
        'admin-id-001',
      );

      expect(result.data?.enviadosComSucesso).toBe(1);
      expect(result.data?.ignoradosSemServicos).toBe(0);
      expect(result.data?.ignoradosInativos).toBe(0);
      expect(result.data?.pendenciasSemEmail).toHaveLength(0);
      expect(sendMailImpl).toHaveBeenCalledOnce();
      expect(logCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            acao: 'ENVIO_RELATORIO_EMAIL_DENTISTA',
            registroTipo: 'PROFISSIONAL',
          }),
        }),
      );
    });
  });

  describe('Cenário 2 — FA01: Dentista sem e-mail cadastrado', () => {
    it('não envia e-mail e registra pendência para o Administrador', async () => {
      const sendMailImpl = vi.fn();
      const logCreate = vi.fn().mockResolvedValue({});

      const profissionalSemEmail = mockProfissional({ email: '' });

      const { service } = buildService({
        profissionais: [profissionalSemEmail],
        records: [mockServiceRecord()],
        sendMailImpl,
        logCreate,
      });

      const result = await service.sendManualReports(
        { inicio: '01/09/2026', fim: '30/09/2026' },
        'admin-id-001',
      );

      expect(result.data?.pendenciasSemEmail).toHaveLength(1);
      expect(result.data?.pendenciasSemEmail[0].profissionalId).toBe(profissionalSemEmail.id);
      expect(result.data?.enviadosComSucesso).toBe(0);
      expect(sendMailImpl).not.toHaveBeenCalled();
      expect(logCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            acao: 'PENDENCIA_DENTISTA_SEM_EMAIL',
          }),
        }),
      );
    });
  });

  describe('Cenário 3 — Envio manual pelo Administrador', () => {
    it('envia relatórios a todos os dentistas ativos com e-mail e serviços no período', async () => {
      const sendMailImpl = vi.fn().mockResolvedValue(undefined);

      const dentista1 = mockProfissional({ id: 'prof-1', nome: 'Dr. A', email: 'a@test.com' });
      const dentista2 = mockProfissional({ id: 'prof-2', nome: 'Dr. B', email: 'b@test.com' });

      const { service, appointmentRepository } = buildService({
        profissionais: [dentista1, dentista2],
        sendMailImpl,
      });

      (appointmentRepository.findMany as ReturnType<typeof vi.fn>).mockImplementation(
        (filter: any) => {
          if (filter.profissionalId === 'prof-1')
            return Promise.resolve([mockServiceRecord({ profissionalId: 'prof-1' })]);
          if (filter.profissionalId === 'prof-2')
            return Promise.resolve([mockServiceRecord({ profissionalId: 'prof-2' })]);
          return Promise.resolve([]);
        },
      );

      const result = await service.sendManualReports(
        { inicio: '01/09/2026', fim: '30/09/2026' },
        'admin-id-001',
      );

      expect(result.data?.enviadosComSucesso).toBe(2);
      expect(sendMailImpl).toHaveBeenCalledTimes(2);
    });
  });

  describe('Cenário 4 — FA02: Falha no envio propaga exceção', () => {
    it('propaga o erro do sendMail para que o BullMQ contabilize a tentativa falha', async () => {
      const smtpError = new Error('SMTP connection refused');
      const sendMailImpl = vi.fn().mockRejectedValue(smtpError);

      const { service } = buildService({
        profissionais: [mockProfissional()],
        records: [mockServiceRecord()],
        sendMailImpl,
      });

      await expect(
        service.sendManualReports({ inicio: '01/09/2026', fim: '30/09/2026' }, 'admin-id-001'),
      ).rejects.toThrow('SMTP connection refused');
    });
  });

  describe('Cenário 5 — FA03: Dentista sem serviços no período', () => {
    it('não envia relatório ao dentista que não possui serviços no período', async () => {
      const sendMailImpl = vi.fn();

      const { service } = buildService({
        profissionais: [mockProfissional()],
        records: [],
        sendMailImpl,
      });

      const result = await service.sendManualReports(
        { inicio: '01/09/2026', fim: '30/09/2026' },
        'admin-id-001',
      );

      expect(result.data?.ignoradosSemServicos).toBe(1);
      expect(result.data?.enviadosComSucesso).toBe(0);
      expect(sendMailImpl).not.toHaveBeenCalled();
    });
  });

  describe('Cenário 6 — FA04: Dentista inativo', () => {
    it('não envia relatório ao dentista inativo', async () => {
      const sendMailImpl = vi.fn();

      const { service } = buildService({
        profissionais: [mockProfissional({ ativo: false })],
        records: [mockServiceRecord()],
        sendMailImpl,
      });

      const result = await service.sendManualReports(
        { inicio: '01/09/2026', fim: '30/09/2026' },
        'admin-id-001',
      );

      expect(result.data?.ignoradosInativos).toBe(1);
      expect(result.data?.enviadosComSucesso).toBe(0);
      expect(sendMailImpl).not.toHaveBeenCalled();
    });
  });

  describe('Cenário 7 — Auditoria do envio', () => {
    it('registra data e destinatário no log de auditoria após o envio', async () => {
      const logCreate = vi.fn().mockResolvedValue({});

      const { service } = buildService({
        profissionais: [mockProfissional({ email: 'dentista@test.com' })],
        records: [mockServiceRecord({ statusRepasse: StatusRepasse.PAGO })],
        logCreate,
      });

      await service.sendManualReports(
        { inicio: '01/09/2026', fim: '30/09/2026' },
        'admin-id-001',
      );

      const chamada = logCreate.mock.calls.find((call: any[]) =>
        call[0]?.data?.acao === 'ENVIO_RELATORIO_EMAIL_DENTISTA',
      );

      expect(chamada).toBeDefined();
      const dados = JSON.parse(chamada![0].data.detalhes);
      expect(dados.destinatario).toBe('dentista@test.com');
      expect(dados.periodo).toEqual({ inicio: '01/09/2026', fim: '30/09/2026' });
    });
  });

  describe('Validações de entrada', () => {
    it('rejeita data inválida com BadRequestException', async () => {
      const { service } = buildService();

      await expect(
        service.sendManualReports({ inicio: '99/99/9999', fim: '30/09/2026' }, 'admin-id-001'),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejeita período invertido (início > fim) com BadRequestException', async () => {
      const { service } = buildService();

      await expect(
        service.sendManualReports({ inicio: '30/09/2026', fim: '01/09/2026' }, 'admin-id-001'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('RN04 — Repasse ESTORNADO excluído do total do dentista', () => {
    it('não inclui repasse ESTORNADO no totalProfissional enviado ao dentista', async () => {
      const sentEmails: any[] = [];
      const sendMailImpl = vi.fn().mockImplementation((dto: any) => {
        sentEmails.push(dto);
        return Promise.resolve();
      });

      const { service } = buildService({
        profissionais: [mockProfissional()],
        records: [
          mockServiceRecord({
            id: 's_estornado',
            valorBruto: 200,
            valorProfissional: 120,
            valorClinica: 80,
            statusRepasse: StatusRepasse.ESTORNADO,
          }),
          mockServiceRecord({
            id: 's_pendente',
            valorBruto: 100,
            valorProfissional: 60,
            valorClinica: 40,
            statusRepasse: StatusRepasse.PENDENTE,
          }),
        ],
        sendMailImpl,
      });

      await service.sendManualReports(
        { inicio: '01/09/2026', fim: '30/09/2026' },
        'admin-id-001',
      );

      expect(sendMailImpl).toHaveBeenCalledOnce();

      const htmlEnviado: string = sentEmails[0].html ?? '';
      expect(htmlEnviado).toContain('60');
    });
  });

  describe('sendAutomaticMonthlyReports — fluxo automático', () => {
    it('executa sem lançar exceções e retorna summary', async () => {
      const { service } = buildService({
        profissionais: [mockProfissional()],
        records: [mockServiceRecord({ statusRepasse: StatusRepasse.PAGO })],
      });

      const summary = await service.sendAutomaticMonthlyReports();

      expect(summary).toMatchObject({
        enviadosComSucesso: 1,
        ignoradosInativos: 0,
        ignoradosSemServicos: 0,
        pendenciasSemEmail: [],
      });
    });

    it('usa admin-id padrão quando não há usuário ADMIN no banco', async () => {
      const { service, prisma } = buildService({
        profissionais: [mockProfissional()],
        records: [mockServiceRecord()],
      });

      prisma.usuario.findFirst.mockResolvedValue(null);

      await expect(service.sendAutomaticMonthlyReports()).resolves.not.toThrow();
    });
  });

  describe('Seleção de dentistas pelo Administrador', () => {
    it('consulta apenas os dentistas selecionados em profissionalIds (sem duplicar o profissionalId legado)', async () => {
      const { service, prisma } = buildService();

      await service.sendManualReports(
        {
          inicio: '01/09/2026',
          fim: '30/09/2026',
          profissionalIds: ['507f1f77bcf86cd799439012', '507f1f77bcf86cd799439013'],
          profissionalId: '507f1f77bcf86cd799439012',
        },
        'admin-id-001',
      );

      expect(prisma.profissional.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: { in: ['507f1f77bcf86cd799439012', '507f1f77bcf86cd799439013'] } },
        }),
      );
    });

    it('avalia todos os dentistas quando nenhum é selecionado', async () => {
      const { service, prisma } = buildService();

      await service.sendManualReports({ inicio: '01/09/2026', fim: '30/09/2026' }, 'admin-id-001');

      expect(prisma.profissional.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} }),
      );
    });

    it('retorna destinatário e data de cada envio para auditoria', async () => {
      const { service } = buildService({
        profissionais: [mockProfissional({ email: ' dentista@test.com ' })],
        records: [mockServiceRecord()],
      });

      const result = await service.sendManualReports(
        { inicio: '01/09/2026', fim: '30/09/2026' },
        'admin-id-001',
      );

      expect(result.data?.enviados).toHaveLength(1);
      expect(result.data?.enviados[0]).toMatchObject({
        profissionalId: '507f1f77bcf86cd799439012',
        destinatario: 'dentista@test.com',
      });
      expect(Number.isNaN(Date.parse(result.data!.enviados[0].enviadoEm))).toBe(false);
    });

    it('FA01: bloqueia o dentista sem e-mail e segue enviando aos demais selecionados', async () => {
      const sendMailImpl = vi.fn().mockResolvedValue(undefined);
      const semEmail = mockProfissional({ id: '507f1f77bcf86cd799439013', nome: 'Dra. Sem E-mail', email: '   ' });
      const comEmail = mockProfissional();

      const { service } = buildService({
        profissionais: [semEmail, comEmail],
        records: [mockServiceRecord()],
        sendMailImpl,
      });

      const result = await service.sendManualReports(
        {
          inicio: '01/09/2026',
          fim: '30/09/2026',
          profissionalIds: [semEmail.id, comEmail.id],
        },
        'admin-id-001',
      );

      expect(sendMailImpl).toHaveBeenCalledOnce();
      expect(sendMailImpl).toHaveBeenCalledWith(expect.objectContaining({ to: comEmail.email }));
      expect(result.data?.enviadosComSucesso).toBe(1);
      expect(result.data?.pendenciasSemEmail).toEqual([
        expect.objectContaining({ profissionalId: semEmail.id, nome: 'Dra. Sem E-mail' }),
      ]);
    });
  });

  describe('FA01 — listagem de pendências de e-mail para o Administrador', () => {
    it('lista dentistas ativos sem e-mail com a data da última pendência registrada', async () => {
      const ultima = new Date(Date.UTC(2026, 9, 1, 12));
      const logFindMany = vi.fn().mockResolvedValue([
        { registroId: '507f1f77bcf86cd799439013', criadoEm: ultima },
        { registroId: '507f1f77bcf86cd799439013', criadoEm: new Date(Date.UTC(2026, 8, 1)) },
      ]);

      const { service, prisma } = buildService({
        profissionais: [
          mockProfissional(),
          mockProfissional({ id: '507f1f77bcf86cd799439013', nome: 'Dra. Sem E-mail', email: '' }),
          mockProfissional({ id: '507f1f77bcf86cd799439014', nome: 'Dr. Nunca Avisado', email: 'invalido' }),
        ],
        logFindMany,
      });

      const result = await service.listEmailPendencies();

      expect(prisma.profissional.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { ativo: true } }),
      );
      expect(result.data).toEqual([
        expect.objectContaining({
          profissionalId: '507f1f77bcf86cd799439013',
          ultimaPendenciaEm: ultima.toISOString(),
        }),
        expect.objectContaining({
          profissionalId: '507f1f77bcf86cd799439014',
          ultimaPendenciaEm: null,
        }),
      ]);
    });

    it('retorna lista vazia sem consultar a auditoria quando todos têm e-mail', async () => {
      const logFindMany = vi.fn();
      const { service } = buildService({ profissionais: [mockProfissional()], logFindMany });

      const result = await service.listEmailPendencies();

      expect(result.data).toEqual([]);
      expect(logFindMany).not.toHaveBeenCalled();
    });
  });
});
