import { BadRequestException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { StatusPagamento, StatusRepasse } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppointmentService } from './appointment.service.js';
import type { IAppointmentRepository } from '../interfaces/appointment.repository.interface.js';
import type { IProfessionalRepository } from '../../professionals/interfaces/professional.repository.interface.js';
import type { IProcedureRepository } from '../../procedures/interfaces/procedure.repository.interface.js';
import type { IPatientRepository } from '../../patients/interfaces/patient.repository.interface.js';

describe('AppointmentService - registerPayment', () => {
  let service: AppointmentService;
  let appointmentRepository: Partial<IAppointmentRepository>;
  let professionalRepository: Partial<IProfessionalRepository>;
  let procedureRepository: Partial<IProcedureRepository>;
  let patientRepository: Partial<IPatientRepository>;

  const mockServiceRecord = (overrides = {}) => ({
    id: '507f1f77bcf86cd799439014',
    dataAtendimento: new Date('2026-11-10T12:00:00Z'),
    profissionalId: '507f1f77bcf86cd799439012',
    procedimentoId: '507f1f77bcf86cd799439013',
    procedimentoSnapshot: { nome: 'Extração' },
    pacienteId: '507f1f77bcf86cd799439011',
    pacienteSnapshot: { nome: 'Carlos', cpf: '12345678900', tipo: 'PARTICULAR' as const },
    pagamento: {
      forma: 'PIX' as const,
      valorBruto: 500,
      taxaDesconto: 0,
      status: StatusPagamento.PENDENTE,
      valorPago: 0,
      parcelas: [],
    },
    regraAplicada: {
      usouInsumosClinica: false,
      porcentagemProfissional: 50,
    },
    financeiroCalculado: { valorProfissional: 0, valorClinica: 0 },
    statusRepasse: StatusRepasse.PENDENTE,
    dataRepasse: null,
    cancelado: false,
    profissional: { id: '507f1f77bcf86cd799439012', nome: 'Dr. Jorge' },
    procedimentoRef: { id: '507f1f77bcf86cd799439013', nome: 'Extração' },
    ...overrides,
  });

  beforeEach(() => {
    appointmentRepository = {
      findById: vi.fn(),
      updatePayment: vi.fn(),
      createRepasse: vi.fn(),
      findRepassesByServico: vi.fn().mockResolvedValue([]),
      markAsPaid: vi.fn(),
      markRepasseAsPaid: vi.fn(),
      findRepasseById: vi.fn(),
      findPendingRepasses: vi.fn().mockResolvedValue([]),
      findPending: vi.fn().mockResolvedValue([]),
    };
    professionalRepository = {};
    procedureRepository = {};
    patientRepository = {};

    service = new AppointmentService(
      appointmentRepository as IAppointmentRepository,
      professionalRepository as IProfessionalRepository,
      procedureRepository as IProcedureRepository,
      patientRepository as IPatientRepository,
    );
  });

  it('deve registrar pagamento parcial e calcular repasse estritamente proporcional', async () => {
    const record = mockServiceRecord();
    vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);
    vi.mocked(appointmentRepository.updatePayment!).mockImplementation(async (_id, data) => ({
      ...record,
      pagamento: { ...record.pagamento, valorPago: data.valorPago, status: data.statusPagamento },
      financeiroCalculado: { valorProfissional: data.valorProfissional, valorClinica: data.valorClinica },
    } as any));

    const res = await service.registerPayment(record.id, {
      valorPago: 200,
      formaPagamento: 'PIX',
    });

    expect(appointmentRepository.updatePayment).toHaveBeenCalledWith(record.id, expect.objectContaining({
      valorPago: 200,
      valorProfissional: 100, // 50% de 200
      valorClinica: 100,
      statusPagamento: StatusPagamento.PARCIAL,
    }));
    expect(res.data?.valorPago).toBe(200);
    expect(res.data?.valorProfissional).toBe(100);
    expect(res.data?.statusPagamento).toBe(StatusPagamento.PARCIAL);
  });

  it('deve registrar quitação completa quando pagamento atinge o total líquido', async () => {
    const record = mockServiceRecord({
      pagamento: {
        forma: 'PIX' as const,
        valorBruto: 500,
        taxaDesconto: 0,
        status: StatusPagamento.PARCIAL,
        valorPago: 200,
        parcelas: [],
      },
    });
    vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);
    vi.mocked(appointmentRepository.updatePayment!).mockImplementation(async (_id, data) => ({
      ...record,
      pagamento: { ...record.pagamento, valorPago: data.valorPago, status: data.statusPagamento },
      financeiroCalculado: { valorProfissional: data.valorProfissional, valorClinica: data.valorClinica },
    } as any));

    const res = await service.registerPayment(record.id, {
      valorPago: 300,
      formaPagamento: 'CARTAO_CREDITO',
    });

    expect(appointmentRepository.updatePayment).toHaveBeenCalledWith(record.id, expect.objectContaining({
      valorPago: 500,
      valorProfissional: 250, // 50% de 500
      valorClinica: 250,
      statusPagamento: StatusPagamento.PAGO,
    }));
    expect(res.data?.statusPagamento).toBe(StatusPagamento.PAGO);
  });

  it('deve rejeitar se o valor informado exceder o valor líquido restante', async () => {
    const record = mockServiceRecord({
      pagamento: {
        forma: 'PIX' as const,
        valorBruto: 500,
        taxaDesconto: 0,
        status: StatusPagamento.PARCIAL,
        valorPago: 400,
        parcelas: [],
      },
    });
    vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);

    await expect(service.registerPayment(record.id, {
      valorPago: 200, // 400 + 200 = 600 > 500
      formaPagamento: 'DINHEIRO',
    })).rejects.toThrow(BadRequestException);
  });

  it('deve rejeitar se o serviço já estiver totalmente quitado', async () => {
    const record = mockServiceRecord({
      pagamento: {
        forma: 'PIX' as const,
        valorBruto: 500,
        taxaDesconto: 0,
        status: StatusPagamento.PAGO,
        valorPago: 500,
        parcelas: [],
      },
    });
    vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);

    await expect(service.registerPayment(record.id, {
      valorPago: 50,
      formaPagamento: 'PIX',
    })).rejects.toThrow(UnprocessableEntityException);
  });

  it('deve rejeitar se o serviço estiver cancelado', async () => {
    const record = mockServiceRecord({ cancelado: true });
    vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);

    await expect(service.registerPayment(record.id, {
      valorPago: 50,
      formaPagamento: 'PIX',
    })).rejects.toThrow(UnprocessableEntityException);
  });

  it('deve criar um novo registro de Repasse na collection dedicada e reabrir pendência se já estava pago', async () => {
    const record = mockServiceRecord({
      statusRepasse: StatusRepasse.PAGO,
      dataRepasse: new Date('2026-11-15T10:00:00Z'),
      pagamento: {
        forma: 'PIX' as const,
        valorBruto: 500,
        taxaDesconto: 0,
        status: StatusPagamento.PARCIAL,
        valorPago: 200,
        parcelas: [],
      },
    });
    vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);
    vi.mocked(appointmentRepository.updatePayment!).mockImplementation(async (_id, data) => ({
      ...record,
      pagamento: { ...record.pagamento, valorPago: data.valorPago, status: data.statusPagamento },
      financeiroCalculado: { valorProfissional: data.valorProfissional, valorClinica: data.valorClinica },
      statusRepasse: data.statusRepasse ?? record.statusRepasse,
    } as any));

    const res = await service.registerPayment(record.id, {
      valorPago: 100,
      formaPagamento: 'PIX',
    });

    expect(appointmentRepository.createRepasse).toHaveBeenCalledWith({
      servicoRealizadoId: record.id,
      profissionalId: record.profissionalId,
      valorBaseRecebido: 100,
      percentualAplicado: 50,
      valorProfissional: 50, // 50% de 100
      valorClinica: 50,
      status: StatusRepasse.PENDENTE,
      dataGeracao: expect.any(Date),
    });
    expect(res.data?.statusRepasse).toBe(StatusRepasse.PENDENTE);
  });

  it('deve quitar os repasses pendentes ao chamar payRepasse', async () => {
    const record = mockServiceRecord({
      statusRepasse: StatusRepasse.PENDENTE,
    });
    vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);
    vi.mocked(appointmentRepository.markAsPaid!).mockResolvedValue(record as any);
    vi.mocked(appointmentRepository.findRepassesByServico!).mockResolvedValue([
      { id: 'rep1', status: StatusRepasse.PENDENTE, dataGeracao: new Date() } as any,
      { id: 'rep2', status: StatusRepasse.PENDENTE, dataGeracao: new Date() } as any,
    ]);

    await service.payRepasse(record.id);

    expect(appointmentRepository.markRepasseAsPaid).toHaveBeenCalledWith('rep1', expect.any(Date));
    expect(appointmentRepository.markRepasseAsPaid).toHaveBeenCalledWith('rep2', expect.any(Date));
  });

  it('deve lançar NotFoundException se o serviço não existir', async () => {
    vi.mocked(appointmentRepository.findById!).mockResolvedValue(null);

    await expect(service.registerPayment('inexistente', {
      valorPago: 50,
      formaPagamento: 'PIX',
    })).rejects.toThrow(NotFoundException);
  });

  describe('payRepasse — persistência do status', () => {
    it('marca o serviço como PAGO mesmo sem parcelas registradas e sem pagamento do paciente', async () => {
      const record = mockServiceRecord();
      vi.mocked(appointmentRepository.findRepasseById!).mockResolvedValue(null);
      vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);
      vi.mocked(appointmentRepository.findRepassesByServico!).mockResolvedValue([]);

      const res = await service.payRepasse(record.id);

      expect(appointmentRepository.markAsPaid).toHaveBeenCalledWith(record.id, expect.any(Date));
      expect(res.data?.statusRepasse).toBe(StatusRepasse.PAGO);
    });

    it('ao pagar a última parcela pendente, marca o serviço como PAGO mesmo com pagamento PARCIAL', async () => {
      const record = mockServiceRecord({
        pagamento: { forma: 'PIX', valorBruto: 500, taxaDesconto: 0, status: StatusPagamento.PARCIAL, valorPago: 200, parcelas: [] },
      });
      const parcela = { id: 'rep1', servicoRealizadoId: record.id, status: StatusRepasse.PENDENTE, dataGeracao: new Date() };
      vi.mocked(appointmentRepository.findRepasseById!).mockResolvedValue(parcela as any);
      vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);
      vi.mocked(appointmentRepository.findRepassesByServico!).mockResolvedValue([parcela] as any);

      const res = await service.payRepasse('rep1');

      expect(appointmentRepository.markRepasseAsPaid).toHaveBeenCalledWith('rep1', expect.any(Date));
      expect(appointmentRepository.markAsPaid).toHaveBeenCalledWith(record.id, expect.any(Date));
      expect(res.data?.statusRepasse).toBe(StatusRepasse.PAGO);
    });

    it('mantém o serviço PENDENTE quando ainda há outra parcela pendente', async () => {
      const record = mockServiceRecord();
      const rep1 = { id: 'rep1', servicoRealizadoId: record.id, status: StatusRepasse.PENDENTE, dataGeracao: new Date() };
      const rep2 = { id: 'rep2', servicoRealizadoId: record.id, status: StatusRepasse.PENDENTE, dataGeracao: new Date() };
      vi.mocked(appointmentRepository.findRepasseById!).mockResolvedValue(rep1 as any);
      vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);
      vi.mocked(appointmentRepository.findRepassesByServico!).mockResolvedValue([rep1, rep2] as any);

      const res = await service.payRepasse('rep1');

      expect(appointmentRepository.markRepasseAsPaid).toHaveBeenCalledTimes(1);
      expect(appointmentRepository.markAsPaid).not.toHaveBeenCalled();
      expect(res.data?.statusRepasse).toBe(StatusRepasse.PENDENTE);
    });

    it('rejeita pagar serviço cujo repasse já está PAGO', async () => {
      const record = mockServiceRecord({ statusRepasse: StatusRepasse.PAGO });
      vi.mocked(appointmentRepository.findRepasseById!).mockResolvedValue(null);
      vi.mocked(appointmentRepository.findById!).mockResolvedValue(record as any);
      vi.mocked(appointmentRepository.findRepassesByServico!).mockResolvedValue([]);

      await expect(service.payRepasse(record.id)).rejects.toThrow(UnprocessableEntityException);
      expect(appointmentRepository.markAsPaid).not.toHaveBeenCalled();
    });
  });

  describe('getPendingRepasse — lista de repasses pendentes', () => {
    it('inclui serviços pendentes que ainda não têm parcelas na collection de repasses', async () => {
      const semParcela = mockServiceRecord({
        id: '507f1f77bcf86cd799439020',
        financeiroCalculado: { valorProfissional: 250, valorClinica: 250 },
        repasses: [],
      });
      const comParcela = mockServiceRecord({ id: '507f1f77bcf86cd799439021', repasses: [{ id: 'repX' }] });
      vi.mocked(appointmentRepository.findPending!).mockResolvedValue([semParcela, comParcela] as any);

      const res = await service.getPendingRepasse({} as any);

      expect(res.data?.total).toBe(1);
      expect(res.data?.repasses[0]).toMatchObject({
        id: semParcela.id,
        servicoRealizadoId: semParcela.id,
        valorProfissional: 250,
        status: StatusRepasse.PENDENTE,
      });
    });
  });
});
