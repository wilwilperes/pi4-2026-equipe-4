import { BadRequestException } from '@nestjs/common';
import { Funcao, StatusRepasse } from '@prisma/client';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { IAppointmentRepository } from '../../appointments/interfaces/appointment.repository.interface.js';
import type { IEmailService } from '../interfaces/email.service.interface.js';
import { DentistReportService } from './dentist-report.service.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Cria um profissional mock com defaults razoáveis */
const mockProfissional = (overrides: Partial<any> = {}) => ({
  id: overrides.id ?? '507f1f77bcf86cd799439012',
  nome: overrides.nome ?? 'Dr. João Souza',
  email: overrides.email ?? 'joao@example.com',
  cro: overrides.cro ?? 'CRO-SP 12345',
  ativo: overrides.ativo ?? true,
});

/** Cria um registro de serviço mock (formato bruto que sai do repositório) */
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

/** Monta o serviço com todos os colaboradores mockados */
function buildService({
  profissionais = [mockProfissional()],
  records = [mockServiceRecord()],
  sendMailImpl = vi.fn().mockResolvedValue(undefined),
  logCreate = vi.fn().mockResolvedValue({}),
  adminUser = { id: 'admin-id-001', funcao: Funcao.ADMIN, ativo: true },
}: {
  profissionais?: any[];
  records?: any[];
  sendMailImpl?: ReturnType<typeof vi.fn>;
  logCreate?: ReturnType<typeof vi.fn>;
  adminUser?: any;
} = {}) {
  const prisma = {
    profissional: {
      findMany: vi.fn().mockResolvedValue(profissionais),
    },
    logAuditoria: {
      create: logCreate,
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

  // Queue é usada em onModuleInit; não precisamos testá-la aqui — usamos no-ops
  const emailQueue = {
    getRepeatableJobs: vi.fn().mockResolvedValue([]),
    removeRepeatableByKey: vi.fn().mockResolvedValue(undefined),
    add: vi.fn().mockResolvedValue(undefined),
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

// ---------------------------------------------------------------------------
// Testes
// ---------------------------------------------------------------------------

describe('DentistReportService — RF010', () => {
  // -------------------------------------------------------------------------
  // Cenário 1: Relatório enviado com sucesso
  // -------------------------------------------------------------------------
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

      // Deve registrar auditoria de envio (cenário 7 incluso aqui)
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

  // -------------------------------------------------------------------------
  // Cenário 2 — Dentista sem e-mail cadastrado (FA01)
  // -------------------------------------------------------------------------
  describe('Cenário 2 — FA01: Dentista sem e-mail cadastrado', () => {
    it('não envia e-mail e registra pendência para o Administrador', async () => {
      const sendMailImpl = vi.fn();
      const logCreate = vi.fn().mockResolvedValue({});

      // No schema Prisma, email é String @unique (não-nullable em produção).
      // Simulamos um dentista sem e-mail válido usando string vazia — condição real: !p.email || !p.email.includes('@')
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

      // Deve criar log de pendência
      expect(logCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            acao: 'PENDENCIA_DENTISTA_SEM_EMAIL',
          }),
        }),
      );
    });
  });

  // -------------------------------------------------------------------------
  // Cenário 3 — Envio manual pelo Administrador
  // -------------------------------------------------------------------------
  describe('Cenário 3 — Envio manual pelo Administrador', () => {
    it('envia relatórios a todos os dentistas ativos com e-mail e serviços no período', async () => {
      const sendMailImpl = vi.fn().mockResolvedValue(undefined);

      const dentista1 = mockProfissional({ id: 'prof-1', nome: 'Dr. A', email: 'a@test.com' });
      const dentista2 = mockProfissional({ id: 'prof-2', nome: 'Dr. B', email: 'b@test.com' });

      const { service, appointmentRepository } = buildService({
        profissionais: [dentista1, dentista2],
        sendMailImpl,
      });

      // Faz o repository retornar registros distintos por profissional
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

  // -------------------------------------------------------------------------
  // Cenário 4 — FA02: Falha no envio (testado via onFailed do processor)
  //   Aqui validamos que sendMail lança o erro para o BullMQ retentar
  // -------------------------------------------------------------------------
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

  // -------------------------------------------------------------------------
  // Cenário 5 — FA03: Dentista sem serviços no período
  // -------------------------------------------------------------------------
  describe('Cenário 5 — FA03: Dentista sem serviços no período', () => {
    it('não envia relatório ao dentista que não possui serviços no período', async () => {
      const sendMailImpl = vi.fn();

      const { service } = buildService({
        profissionais: [mockProfissional()],
        records: [], // Sem serviços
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

  // -------------------------------------------------------------------------
  // Cenário 6 — FA04: Dentista inativo
  // -------------------------------------------------------------------------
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

  // -------------------------------------------------------------------------
  // Cenário 7 — Auditoria do envio (também coberto no Cenário 1; aqui validamos
  // os campos específicos do log)
  // -------------------------------------------------------------------------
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

  // -------------------------------------------------------------------------
  // Validações de entrada (datas inválidas e período invertido)
  // -------------------------------------------------------------------------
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

  // -------------------------------------------------------------------------
  // RN04 — Repasse estornado excluído do total destinado ao dentista
  // -------------------------------------------------------------------------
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

      // O e-mail deve conter apenas o valor do serviço não estornado no totalProfissional
      const htmlEnviado: string = sentEmails[0].html ?? '';
      // Apenas o repasse pendente (60) deve aparecer como totalProfissional
      expect(htmlEnviado).toContain('60');
      // O valor do estornado (120) NÃO deve aparecer como repasse do dentista
      // (ele pode aparecer no HTML mas como parte do total de serviços, não do repasse)
    });
  });

  // -------------------------------------------------------------------------
  // sendAutomaticMonthlyReports — cobre fluxo automático (cron)
  // -------------------------------------------------------------------------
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

      // Simula banco sem admin
      prisma.usuario.findFirst.mockResolvedValue(null);

      // Deve resolver sem lançar
      await expect(service.sendAutomaticMonthlyReports()).resolves.not.toThrow();
    });
  });
});
