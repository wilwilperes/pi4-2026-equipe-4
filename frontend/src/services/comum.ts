import { ApiError } from './api';

export function rotaInexistente(e: unknown): boolean {
  return e instanceof ApiError && e.status === 404 && /^Cannot (GET|POST|PUT|PATCH|DELETE) /.test(e.message);
}

export function mensagemErro(e: unknown, acao: string): string {
  if (rotaInexistente(e)) {
    return `Não foi possível ${acao}: essa função ainda não está disponível no servidor.`;
  }
  if (e instanceof ApiError) {
    if (e.status === 403) return `Você não tem permissão para ${acao}.`;
    return e.message;
  }
  return `Não foi possível ${acao}. Tente novamente.`;
}

export function normalizarBusca(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}
