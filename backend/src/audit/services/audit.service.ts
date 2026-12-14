import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { Response } from '../../commons/response/response.js';
import {
  AuditLogItemResponse,
  AuditLogsPaginatedResponse,
} from '../DTOs/audit-log-response.dto.js';
import type { GetAuditLogsQueryDto } from '../DTOs/get-audit-logs-query.dto.js';
import {
  AUDIT_REPOSITORY_TOKEN,
  type CreateAuditLogData,
  type IAuditRepository,
} from '../interfaces/audit.repository.interface.js';
import type { IAuditService } from '../interfaces/audit.service.interface.js';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 8;

@Injectable()
export class AuditService implements IAuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @Inject(AUDIT_REPOSITORY_TOKEN)
    private readonly auditRepository: IAuditRepository,
  ) {}

  async register(data: CreateAuditLogData): Promise<void> {
    try {
      await this.auditRepository.create(data);
    } catch (error) {
      this.logger.warn(
        `Falha ao registrar log de auditoria (${data.acao}): ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async getLogs(query: GetAuditLogsQueryDto): Promise<Response<AuditLogsPaginatedResponse>> {
    if (query.dataInicial && query.dataFinal && query.dataInicial > query.dataFinal) {
      throw new BadRequestException(
        'A data inicial deve ser anterior ou igual à data final.',
      );
    }

    const pagina = query.pagina ?? DEFAULT_PAGE;
    const tamanhoPagina = query.tamanhoPagina ?? DEFAULT_PAGE_SIZE;
    const skip = (pagina - 1) * tamanhoPagina;

    const inicio = query.dataInicial
      ? new Date(`${query.dataInicial}T00:00:00.000-03:00`)
      : undefined;
    const fim = query.dataFinal
      ? new Date(`${query.dataFinal}T23:59:59.999-03:00`)
      : undefined;

    const usuarioId =
      query.usuarioId && query.usuarioId !== 'TODOS' ? query.usuarioId : undefined;
    const evento = query.evento && query.evento !== 'TODOS' ? query.evento : undefined;
    const resultado =
      query.resultado && query.resultado !== 'TODOS' ? query.resultado : undefined;

    const { registros, total } = await this.auditRepository.findManyPaginated({
      usuarioId,
      busca: query.busca,
      inicio,
      fim,
      evento,
      resultado,
      skip,
      take: tamanhoPagina,
    });

    const totalPaginas = Math.max(1, Math.ceil(total / tamanhoPagina));

    return Response.Ok<AuditLogsPaginatedResponse>(
      {
        registros: registros.map((item) => AuditLogItemResponse.fromEntity(item)),
        total,
        pagina,
        tamanhoPagina,
        totalPaginas,
      },
      'Logs de auditoria listados com sucesso.',
    );
  }
}
