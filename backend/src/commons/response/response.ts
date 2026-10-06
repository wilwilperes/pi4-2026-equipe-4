export class Response<T> {
  data: T | null;
  status: number;
  message: string;
  success: boolean;
  timestamp: Date;

  constructor(data: T | null, status: number, message: string) {
    this.data = data;
    this.status = status;
    this.message = message;
    this.success = status >= 200 && status < 300;
    this.timestamp = new Date();
  }

  static Ok<T>(
    data: T | null = null,
    message: string = 'Requisição realizada com sucesso.',
  ): Response<T> {
    return new Response<T>(data, 200, message);
  }

  static Created<T>(
    data: T | null = null,
    message: string = 'Recurso criado com sucesso.',
  ): Response<T> {
    return new Response<T>(data, 201, message);
  }

  static NoContent<T>(
    data: T | null = null,
    message: string = 'Requisição bem-sucedida, sem conteúdo.',
  ): Response<T> {
    return new Response<T>(data, 204, message);
  }

  static MovedPermanently<T>(
    data: T | null = null,
    message: string = 'Recurso movido permanentemente.',
  ): Response<T> {
    return new Response<T>(data, 301, message);
  }

  static NotModified<T>(
    data: T | null = null,
    message: string = 'Recurso não modificado.',
  ): Response<T> {
    return new Response<T>(data, 304, message);
  }

  static BadRequest<T>(
    data: T | null = null,
    message: string = 'Requisição inválida.',
  ): Response<T> {
    return new Response<T>(data, 400, message);
  }

  static Unauthorized<T>(
    data: T | null = null,
    message: string = 'Usuário não autenticado.',
  ): Response<T> {
    return new Response<T>(data, 401, message);
  }

  static Forbidden<T>(
    data: T | null = null,
    message: string = 'Acesso negado.',
  ): Response<T> {
    return new Response<T>(data, 403, message);
  }

  static NotFound<T>(
    data: T | null = null,
    message: string = 'Recurso não encontrado.',
  ): Response<T> {
    return new Response<T>(data, 404, message);
  }

  static Conflict<T>(
    data: T | null = null,
    message: string = 'Conflito na requisição.',
  ): Response<T> {
    return new Response<T>(data, 409, message);
  }

  static Unprocessable<T>(
    data: T | null = null,
    message: string = 'Entidade não processável.',
  ): Response<T> {
    return new Response<T>(data, 422, message);
  }

  static InternalError<T>(
    data: T | null = null,
    message: string = 'Erro interno no servidor.',
  ): Response<T> {
    return new Response<T>(data, 500, message);
  }

  static BadGateway<T>(
    data: T | null = null,
    message: string = 'Resposta inválida do gateway.',
  ): Response<T> {
    return new Response<T>(data, 502, message);
  }

  static ServiceUnavailable<T>(
    data: T | null = null,
    message: string = 'Serviço temporariamente indisponível.',
  ): Response<T> {
    return new Response<T>(data, 503, message);
  }

  static GatewayTimeout<T>(
    data: T | null = null,
    message: string = 'Tempo limite do gateway excedido.',
  ): Response<T> {
    return new Response<T>(data, 504, message);
  }
}
