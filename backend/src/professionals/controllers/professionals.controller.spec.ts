import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Response } from '../../commons/response/response.js';
import type { IProfessionalService } from '../interfaces/professional.service.interface.js';
import { ProfessionalsController } from './professionals.controller.js';

describe('ProfessionalsController', () => {
  let controller: ProfessionalsController;
  let service: IProfessionalService;

  const mockResponseDto = {
    id: '660000000000000000000001',
    nome: 'Dra. Juliana',
    email: 'juliana@clinica.com',
    cro: 'CRO-CE 10201',
    especialidade: ['Ortodontia'],
    ativo: true,
    contratos: [],
  };

  beforeEach(() => {
    service = {
      create: vi.fn(),
      getAll: vi.fn(),
      getAllActive: vi.fn(),
      getAllInactive: vi.fn(),
      getById: vi.fn(),
      update: vi.fn(),
      deactivate: vi.fn(),
      activate: vi.fn(),
      getRepassRules: vi.fn(),
      setRepassRule: vi.fn(),
      removeRepassRule: vi.fn(),
    };

    controller = new ProfessionalsController(service);
  });

  it('deve chamar create do service', async () => {
    const dto = {
      nome: 'Dra. Juliana',
      email: 'juliana@clinica.com',
      cro: 'CRO-CE 10201',
      especialidade: ['Ortodontia'],
    };
    vi.mocked(service.create).mockResolvedValue(Response.Created(mockResponseDto as any));

    const result = await controller.create(dto);
    expect(result.data?.id).toBe(mockResponseDto.id);
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('deve chamar getAll do service', async () => {
    vi.mocked(service.getAll).mockResolvedValue(Response.Ok([mockResponseDto as any]));

    const result = await controller.getAll();
    expect(result.data).toHaveLength(1);
    expect(service.getAll).toHaveBeenCalled();
  });

  it('deve chamar getAllActive do service', async () => {
    vi.mocked(service.getAllActive).mockResolvedValue(Response.Ok([mockResponseDto as any]));

    const result = await controller.getAllActivated();
    expect(result.data).toHaveLength(1);
    expect(service.getAllActive).toHaveBeenCalled();
  });

  it('deve chamar getAllInactive do service', async () => {
    vi.mocked(service.getAllInactive).mockResolvedValue(Response.Ok([{ ...mockResponseDto, ativo: false } as any]));

    const result = await controller.getAllDeactivated();
    expect(result.data).toHaveLength(1);
    expect(service.getAllInactive).toHaveBeenCalled();
  });

  it('deve chamar getById do service', async () => {
    vi.mocked(service.getById).mockResolvedValue(Response.Ok(mockResponseDto as any));

    const result = await controller.getById('660000000000000000000001');
    expect(result.data?.id).toBe(mockResponseDto.id);
    expect(service.getById).toHaveBeenCalledWith('660000000000000000000001');
  });

  it('deve chamar update do service', async () => {
    const dto = { nome: 'Dra. Juliana Mendes' };
    vi.mocked(service.update).mockResolvedValue(Response.Ok({ ...mockResponseDto, nome: 'Dra. Juliana Mendes' } as any));

    const result = await controller.update('660000000000000000000001', dto);
    expect(result.data?.nome).toBe('Dra. Juliana Mendes');
    expect(service.update).toHaveBeenCalledWith('660000000000000000000001', dto);
  });

  it('deve chamar deactivate do service', async () => {
    vi.mocked(service.deactivate).mockResolvedValue(Response.Ok({ id: '660000000000000000000001', ativo: false }));

    const result = await controller.deactivate('660000000000000000000001');
    expect(result.data?.ativo).toBe(false);
    expect(service.deactivate).toHaveBeenCalledWith('660000000000000000000001');
  });

  it('deve chamar activate do service', async () => {
    vi.mocked(service.activate).mockResolvedValue(Response.Ok({ id: '660000000000000000000001', ativo: true }));

    const result = await controller.activate('660000000000000000000001');
    expect(result.data?.ativo).toBe(true);
    expect(service.activate).toHaveBeenCalledWith('660000000000000000000001');
  });

  it('deve chamar getRepassRules do service', async () => {
    const rule = {
      profissionalId: '660000000000000000000001',
      procedimentoId: '670000000000000000000001',
      percentualPadrao: 60,
      percentualComInsumoClinica: 50,
      porcentagemPadrao: 60,
      porcentagemComInsumoClinica: 50,
    };
    vi.mocked(service.getRepassRules).mockResolvedValue(Response.Ok([rule]));

    const result = await controller.getRepassRules('660000000000000000000001');
    expect(result.data).toHaveLength(1);
    expect(service.getRepassRules).toHaveBeenCalledWith('660000000000000000000001');
  });

  it('deve chamar setRepassRule do service', async () => {
    const dto = { percentualPadrao: 60, percentualComInsumoClinica: 50 };
    const expected = {
      profissionalId: '660000000000000000000001',
      procedimentoId: '670000000000000000000001',
      percentualPadrao: 60,
      percentualComInsumoClinica: 50,
      porcentagemPadrao: 60,
      porcentagemComInsumoClinica: 50,
    };
    vi.mocked(service.setRepassRule).mockResolvedValue(Response.Ok(expected));

    const result = await controller.setRepassRule(
      '660000000000000000000001',
      '670000000000000000000001',
      dto,
    );
    expect(result.data?.percentualPadrao).toBe(60);
    expect(service.setRepassRule).toHaveBeenCalledWith(
      '660000000000000000000001',
      '670000000000000000000001',
      dto,
    );
  });

  it('deve chamar removeRepassRule do service', async () => {
    vi.mocked(service.removeRepassRule).mockResolvedValue(
      Response.Ok({
        profissionalId: '660000000000000000000001',
        procedimentoId: '670000000000000000000001',
        removido: true,
      }),
    );

    const result = await controller.removeRepassRule(
      '660000000000000000000001',
      '670000000000000000000001',
    );
    expect(result.data?.removido).toBe(true);
    expect(service.removeRepassRule).toHaveBeenCalledWith(
      '660000000000000000000001',
      '670000000000000000000001',
    );
  });
});
