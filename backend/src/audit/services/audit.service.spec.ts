import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IAuditRepository } from '../interfaces/audit.repository.interface.js';
import { AuditService } from './audit.service.js';

describe('AuditService', () => {
  let service: AuditService;
  let repository: IAuditRepository;

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      findManyPaginated: vi.fn(),
    };
    service = new AuditService(repository);
  });

  it('deve registrar log de auditoria no repositório', async () => {
    await service.register({
      usuarioId: '660000000000000000000001',
      usuarioNome: 'Admin',
      email: 'admin@integrare.com',
      ip: '127.0.0.1',
      acao: 'LOGIN',
      resultado: 'SUCESSO',
    });

    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        acao: 'LOGIN',
        resultado: 'SUCESSO',
        ip: '127.0.0.1',
      }),
    );
  });

  it('não deve propagar erro caso a gravação de auditoria falhe', async () => {
    vi.mocked(repository.create).mockRejectedValue(new Error('DB down'));

    await expect(
      service.register({ acao: 'LOGIN', resultado: 'FALHA' }),
    ).resolves.toBeUndefined();
  });

  it('deve rejeitar quando dataInicial for posterior a dataFinal', async () => {
    await expect(
      service.getLogs({ dataInicial: '2026-10-25', dataFinal: '2026-10-20' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('deve retornar registros paginados e formatados corretamente', async () => {
    const criadoEm = new Date('2026-10-20T12:42:18.000Z');
    vi.mocked(repository.findManyPaginated).mockResolvedValue({
      total: 1,
      registros: [
        {
          id: '660000000000000000000099',
          usuarioId: '660000000000000000000001',
          usuario: { nome: 'Mariana Costa', email: 'mariana@integrare.com' },
          usuarioNome: 'Mariana Costa',
          email: 'mariana@integrare.com',
          ip: '192.168.1.12',
          acao: 'LOGIN',
          resultado: 'SUCESSO',
          registroTipo: null,
          registroId: null,
          detalhes: null,
          criadoEm,
        },
      ],
    });

    const response = await service.getLogs({
      usuarioId: '660000000000000000000001',
      busca: 'mariana',
      dataInicial: '2026-10-01',
      dataFinal: '2026-10-31',
      evento: 'LOGIN',
      resultado: 'SUCESSO',
      pagina: 1,
      tamanhoPagina: 8,
    });

    expect(repository.findManyPaginated).toHaveBeenCalledWith({
      usuarioId: '660000000000000000000001',
      busca: 'mariana',
      inicio: new Date('2026-10-01T00:00:00.000-03:00'),
      fim: new Date('2026-10-31T23:59:59.999-03:00'),
      evento: 'LOGIN',
      resultado: 'SUCESSO',
      skip: 0,
      take: 8,
    });
    expect(response.success).toBe(true);
    expect(response.data).toEqual({
      registros: [
        {
          id: '660000000000000000000099',
          usuario: 'Mariana Costa',
          email: 'mariana@integrare.com',
          dataHora: criadoEm.toISOString(),
          ip: '192.168.1.12',
          evento: 'LOGIN',
          resultado: 'SUCESSO',
        },
      ],
      total: 1,
      pagina: 1,
      tamanhoPagina: 8,
      totalPaginas: 1,
    });
  });

  it('deve ignorar filtros TODOS ao consultar o repositório', async () => {
    vi.mocked(repository.findManyPaginated).mockResolvedValue({
      total: 0,
      registros: [],
    });

    await service.getLogs({ usuarioId: 'TODOS', evento: 'TODOS', resultado: 'TODOS' });

    expect(repository.findManyPaginated).toHaveBeenCalledWith(
      expect.objectContaining({
        usuarioId: undefined,
        evento: undefined,
        resultado: undefined,
        skip: 0,
        take: 8,
      }),
    );
  });
});
