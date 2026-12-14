import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Response } from '../../commons/response/response.js';
import type { IAuditService } from '../interfaces/audit.service.interface.js';
import { AuditController } from './audit.controller.js';

describe('AuditController', () => {
  let controller: AuditController;
  let service: IAuditService;

  beforeEach(() => {
    service = {
      register: vi.fn(),
      getLogs: vi.fn(),
    };
    controller = new AuditController(service);
  });

  it('deve delegar a consulta de logs ao AuditService', async () => {
    const payload = {
      registros: [],
      total: 0,
      pagina: 1,
      tamanhoPagina: 8,
      totalPaginas: 1,
    };
    vi.mocked(service.getLogs).mockResolvedValue(Response.Ok(payload));

    const query = { busca: 'admin', pagina: 1, tamanhoPagina: 8 };
    const result = await controller.getAllLogs(query);

    expect(service.getLogs).toHaveBeenCalledWith(query);
    expect(result.data).toEqual(payload);
  });
});
