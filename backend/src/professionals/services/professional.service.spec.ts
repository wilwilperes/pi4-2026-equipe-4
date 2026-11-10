import { describe, expect, it, vi } from 'vitest';
import { ConflictException } from '@nestjs/common';
import { ProfessionalService } from './professional.service.js';
import type { IProfessionalRepository } from '../interfaces/professional.repository.interface.js';
import type { IProcedureRepository } from '../../procedures/interfaces/procedure.repository.interface.js';
import type { CreateProfessionalDto } from '../DTOs/create-professional.dto.js';

const profissionalExistente = (overrides: Partial<any> = {}) => ({
  id: '507f1f77bcf86cd799439012',
  nome: 'Dra. Juliana Mendes',
  email: 'juliana.mendes@clinica.com',
  cro: 'CRO-CE 10201',
  especialidade: ['Clínico Geral'],
  ativo: true,
  anonimizado: false,
  criadoEm: new Date(),
  dadosBancarios: null,
  contratos: [],
  ...overrides,
});

const criarService = (repo: Partial<IProfessionalRepository>) =>
  new ProfessionalService(
    repo as IProfessionalRepository,
    {} as IProcedureRepository,
  );

const dtoNovo = (overrides: Partial<CreateProfessionalDto> = {}): CreateProfessionalDto => ({
  nome: 'Dr. Novo Teste',
  email: 'novo@integrare.com',
  cro: 'CRO-CE 10201',
  especialidade: ['Clínico Geral'],
  ...overrides,
});

describe('ProfessionalService.create - unicidade de CRO (RF-03 / CT-011)', () => {
  it('rejeita com 409 CRO_JA_CADASTRADO quando o CRO já existe e não grava o registro', async () => {
    const create = vi.fn();
    const service = criarService({
      findByEmail: vi.fn().mockResolvedValue(null),
      findByCro: vi.fn().mockResolvedValue(profissionalExistente()),
      create,
    });

    const tentativa = service.create(dtoNovo());

    await expect(tentativa).rejects.toBeInstanceOf(ConflictException);
    await expect(tentativa).rejects.toMatchObject({
      response: {
        codigo: 'CRO_JA_CADASTRADO',
        mensagem: 'CRO já associado a outro dentista.',
      },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('consulta o CRO sem espaços nas pontas', async () => {
    const findByCro = vi.fn().mockResolvedValue(profissionalExistente());
    const service = criarService({
      findByEmail: vi.fn().mockResolvedValue(null),
      findByCro,
      create: vi.fn(),
    });

    await expect(service.create(dtoNovo({ cro: '  CRO-CE 10201  ' }))).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(findByCro).toHaveBeenCalledWith('CRO-CE 10201');
  });

  it('continua rejeitando e-mail duplicado com EMAIL_JA_CADASTRADO', async () => {
    const findByCro = vi.fn();
    const service = criarService({
      findByEmail: vi.fn().mockResolvedValue(profissionalExistente()),
      findByCro,
      create: vi.fn(),
    });

    await expect(service.create(dtoNovo({ cro: 'CRO-CE 99999' }))).rejects.toMatchObject({
      response: { codigo: 'EMAIL_JA_CADASTRADO' },
    });
    expect(findByCro).not.toHaveBeenCalled();
  });

  it('cadastra normalmente quando o CRO é inédito', async () => {
    const criado = profissionalExistente({
      id: '507f1f77bcf86cd799439099',
      nome: 'Dr. Novo Teste',
      email: 'novo@integrare.com',
      cro: 'CRO-CE 99999',
    });
    const create = vi.fn().mockResolvedValue(criado);
    const service = criarService({
      findByEmail: vi.fn().mockResolvedValue(null),
      findByCro: vi.fn().mockResolvedValue(null),
      create,
    });

    const r = await service.create(dtoNovo({ cro: 'CRO-CE 99999' }));

    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ cro: 'CRO-CE 99999' }));
    expect(r.status).toBe(201);
  });
});
