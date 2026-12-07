const BASE_URL = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'integrare.token';

export const MENSAGEM_SESSAO_EXPIRADA = 'Sessão expirada. Faça login novamente.';
export const MENSAGEM_ACESSO_NEGADO = 'Acesso negado para a função informada.';

interface ApiEnvelope<T> {
  data: T | null;
  status: number;
  message: string;
  success: boolean;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const tokenStorage = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      return;
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      return;
    }
  },
};

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = tokenStorage.get();

  let res: Response;
  try {
    const headers = new Headers(init?.headers);
    const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
    if (!isFormData && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) headers.set('Authorization', `Bearer ${token}`);

    res = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers,
    });
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor.');
  }

  const text = await res.text();
  let body: ApiEnvelope<T> | undefined;
  try {
    body = text ? JSON.parse(text) : undefined;
  } catch {
    body = undefined;
  }

  if (!res.ok || body?.success === false) {
    if (token && res.status === 401) {
      if (token === tokenStorage.get()) onUnauthorized?.();
      throw new ApiError(401, MENSAGEM_SESSAO_EXPIRADA);
    }
    if (token && res.status === 403) {
      throw new ApiError(403, MENSAGEM_ACESSO_NEGADO);
    }
    throw new ApiError(res.status, body?.message ?? `Erro ${res.status}.`);
  }

  return body?.data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(data) }),
  put: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(data) }),
  patch: <T>(path: string, data?: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(data) }),
  upload: <T>(path: string, data: FormData) =>
    request<T>(path, { method: 'POST', body: data }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export function urlArquivo(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}
