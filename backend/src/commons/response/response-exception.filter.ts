import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Response as ExpressResponse } from 'express';
import { Response } from './response.js';

@Catch()
export class ResponseExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const expressResponse = ctx.getResponse<ExpressResponse>();

    let status = 500;
    let message = 'Erro interno no servidor.';
    let codigo = 'ERRO_INTERNO';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      message = this.extractMessage(body, status);
      codigo = this.extractCode(body, status);
    }

    // codigo/mensagem seguem o contrato da API. Os campos da Response original
    // são mantidos para não quebrar consumidores que já usam esse envelope.
    expressResponse.status(status).json({
      ...new Response(null, status, message),
      codigo,
      mensagem: message,
    });
  }

  private extractMessage(body: string | object, status: number): string {
    if (typeof body === 'string') return body;
    const record = body as Record<string, unknown>;
    const candidate = record.mensagem ?? record.message;
    if (Array.isArray(candidate)) return candidate.join('; ');
    if (typeof candidate === 'string') return candidate;
    return `Erro ${status}.`;
  }

  private extractCode(body: string | object, status: number): string {
    if (typeof body !== 'string') {
      const code = (body as Record<string, unknown>).codigo;
      if (typeof code === 'string' && code.trim()) return code;
    }
    switch (status) {
      case 400: {
        const message = typeof body === 'string' ? body : String((body as Record<string, unknown>).message ?? (body as Record<string, unknown>).mensagem ?? '');
        const prefix = /([A-Z][A-Z0-9_]+):/.exec(message)?.[1];
        return prefix ?? 'DADOS_INVALIDOS';
      }
      case 401: return 'NAO_AUTENTICADO';
      case 403: return 'SEM_PERMISSAO';
      case 404: return 'NAO_ENCONTRADO';
      case 409: return 'CONFLITO';
      case 422: return 'REGRA_NEGOCIO_NAO_ATENDIDA';
      case 429: return 'MUITAS_TENTATIVAS';
      default: return 'ERRO_INTERNO';
    }
  }
}
