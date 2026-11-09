import { describe, expect, it, vi } from 'vitest';
import { StatusRepasse } from '@prisma/client';
import { FinanceService } from './finance.service.js';
import type { IAppointmentRepository } from '../../appointments/interfaces/appointment.repository.interface.js';

const mockServiceRecord = (overrides: Partial<any> = {}) => ({
  id: overrides.id ?? '507f1f77bcf86cd799439099',
  dataAtendimento: overrides.dataAtendimento ?? new Date(Date.UTC(2026, 10, 15)),
  profissionalId: overrides.profissionalId ?? '507f1f77bcf86cd799439012',
  procedimentoId: overrides.procedimentoId ?? '507f1f77bcf86cd799439013',
  procedimentoSnapshot: { nome: overrides.procedimentoNome ?? 'Procedimento Teste' },
  atendenteId: '507f1f77bcf86cd799439010',
  pacienteId: '507f1f77bcf86cd799439011',
  pacienteSnapshot: {
    nome: 'Paciente Teste',
    cpf: '12345678900',
    tipo: 'PARTICULAR' as const,
  },
  pagamento: {
    forma: 'PIX' as const,
    valorBruto: overrides.valorBruto ?? 200,
    taxaDesconto: overrides.taxaDesconto ?? 0,
  },
  regraAplicada: {
    usouInsumosClinica: false,
    porcentagemProfissional: overrides.percentualAplicado ?? 60,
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
    id: overrides.procedimentoId ?? '507f1f77bcf86cd799439013',
    nome: overrides.procedimentoNome ?? 'Procedimento Teste',
  },
});

describe('FinanceService (dados fixos)', () => {
  it('lista tudo sem filtros', () => {
    const r = new FinanceService().listServices({});
    expect(r.data?.total).toBe(4);
  });

  it('filtra por período e status', () => {
    const r = new FinanceService().listServices({
      inicio: '01/11/2026',
      fim: '30/11/2026',
      statusRepasse: 'PENDENTE',
    });
    expect(r.data?.total).toBe(2);
  });

  it('retorna mensagem quando não há resultados', () => {
    const r = new FinanceService().listServices({
      inicio: '01/01/2020',
      fim: '02/01/2020',
    });
    expect(r.data?.total).toBe(0);
    expect(r.data?.mensagem).toBe('Não há registros para os filtros aplicados');
  });

  it('quita repasse e rejeita segunda quitação', () => {
    const service = new FinanceService();
    const id = '507f1f77bcf86cd799439031';
    const r = service.payTransfer(id, { dataRepasse: '15/11/2026' });
    expect(r.data).toEqual({
      id,
      statusRepasse: 'PAGO',
      dataRepasse: '15/11/2026',
    });
    expect(() => service.payTransfer(id, {})).toThrow();
  });

  it('relatório soma corretamente usando fixtures', async () => {
    const r = await new FinanceService().financialReport({
      inicio: '01/11/2026',
      fim: '30/11/2026',
    });
    expect(r.data).toMatchObject({
      quantidadeServicos: 3,
      totalLiquido: 400,
      totalClinica: 178,
      totalProfissionais: 222,
      totalRepassesPagos: 72,
      totalRepassesPendentes: 150,
    });
    expect(r.data?.servicos).toHaveLength(3);
  });

  it('rejeita período invertido e data inválida', async () => {
    const s = new FinanceService();
    await expect(
      s.financialReport({ inicio: '30/11/2026', fim: '01/11/2026' }),
    ).rejects.toThrow();
    await expect(
      s.financialReport({ inicio: '31/02/2026', fim: '01/03/2026' }),
    ).rejects.toThrow();
  });
});

describe('FinanceService com AppointmentRepository (RF009 e RN04)', () => {
  it('Cenário 1: gera relatório financeiro com serviços do banco e detalhamento', async () => {
    const mockRepo: Partial<IAppointmentRepository> = {
      findMany: vi.fn().mockResolvedValue([
        mockServiceRecord({
          id: 's1',
          valorBruto: 200,
          valorProfissional: 120,
          valorClinica: 80,
          statusRepasse: StatusRepasse.PENDENTE,
        }),
        mockServiceRecord({
          id: 's2',
          valorBruto: 150,
          valorProfissional: 90,
          valorClinica: 60,
          statusRepasse: StatusRepasse.PAGO,
          dataRepasse: new Date(Date.UTC(2026, 10, 16)),
        }),
      ]),
    };

    const service = new FinanceService(mockRepo as IAppointmentRepository);
    const result = await service.financialReport({
      inicio: '01/11/2026',
      fim: '30/11/2026',
    });

    expect(result.data).toMatchObject({
      periodo: { inicio: '01/11/2026', fim: '30/11/2026' },
      quantidadeServicos: 2,
      totalLiquido: 350,
      totalClinica: 140,
      totalProfissionais: 210,
      totalRepassesPagos: 90,
      totalRepassesPendentes: 120,
    });
    expect(result.data?.servicos).toHaveLength(2);
    expect(result.data?.servicos[0].id).toBe('s1');
    expect(result.data?.servicos[1].id).toBe('s2');
  });

  it('Cenário 2 (RN04): repasse estornado é excluído dos dentistas e somado à clínica', async () => {
    const mockRepo: Partial<IAppointmentRepository> = {
      findMany: vi.fn().mockResolvedValue([
        mockServiceRecord({
          id: 's_estornado',
          valorBruto: 200,
          valorProfissional: 120,
          valorClinica: 80,
          statusRepasse: StatusRepasse.ESTORNADO,
        }),
        mockServiceRecord({
          id: 's_pago',
          valorBruto: 100,
          valorProfissional: 60,
          valorClinica: 40,
          statusRepasse: StatusRepasse.PAGO,
          dataRepasse: new Date(Date.UTC(2026, 10, 16)),
        }),
      ]),
    };

    const service = new FinanceService(mockRepo as IAppointmentRepository);
    const result = await service.financialReport({
      inicio: '01/11/2026',
      fim: '30/11/2026',
    });

    // O valor do serviço permanece no total de serviços (200 + 100 = 300)
    // O repasse estornado (120) não é somado ao total destinado aos dentistas: totalProfissionais = 60
    // O valor integral do serviço estornado compõe o total da clínica (80 + 120 = 200; totalClinica = 200 + 40 = 240)
    expect(result.data).toMatchObject({
      quantidadeServicos: 2,
      totalLiquido: 300,
      totalClinica: 240,
      totalProfissionais: 60,
      totalRepassesPagos: 60,
      totalRepassesPendentes: 0,
    });
    expect(result.data?.servicos).toHaveLength(2);
    expect(result.data?.servicos[0].statusRepasse).toBe(StatusRepasse.ESTORNADO);
  });

  it('Cenário 3: período sem serviços retorna totalizadores zerados e mensagem explicativa', async () => {
    const mockRepo: Partial<IAppointmentRepository> = {
      findMany: vi.fn().mockResolvedValue([]),
    };

    const service = new FinanceService(mockRepo as IAppointmentRepository);
    const result = await service.financialReport({
      inicio: '01/11/2026',
      fim: '30/11/2026',
    });

    expect(result.data).toMatchObject({
      quantidadeServicos: 0,
      totalLiquido: 0,
      totalClinica: 0,
      totalProfissionais: 0,
      totalRepassesPagos: 0,
      totalRepassesPendentes: 0,
      mensagem: 'Não existem serviços realizados no período selecionado',
    });
    expect(result.data?.servicos).toEqual([]);
  });
});
