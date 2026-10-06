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

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = this.extractMessage(exception.getResponse(), status);
    }

    expressResponse.status(status).json(new Response(null, status, message));
  }

  private extractMessage(body: string | object, status: number): string {
    if (typeof body === 'string') return body;
    const candidate =
      (body as Record<string, unknown>).mensagem ??
      (body as Record<string, unknown>).message;
    if (Array.isArray(candidate)) return candidate.join('; ');
    if (typeof candidate === 'string') return candidate;
    return `Erro ${status}.`;
  }
}
