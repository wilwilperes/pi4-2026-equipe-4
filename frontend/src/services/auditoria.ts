import { api } from './api';

export type ResultadoAuditoria = 'SUCESSO' | 'FALHA';
export type EventoAuditoriaFiltro = 'TODOS' | 'LOGIN' | 'LOGOUT' | 'ACESSO_NEGADO';
export type ResultadoAuditoriaFiltro = 'TODOS' | ResultadoAuditoria;

export interface RegistroAuditoria {
  id: string;
  usuario: string;
  email: string;
  dataHora: string;
  ip: string;
  evento: string;
  detalhe?: string;
  resultado: ResultadoAuditoria;
}

export interface FiltrosConsultaAuditoria {
  usuarioId?: string;
  busca?: string;
  dataInicial?: string;
  dataFinal?: string;
  evento?: EventoAuditoriaFiltro;
  resultado?: ResultadoAuditoriaFiltro;
  pagina?: number;
  tamanhoPagina?: number;
}

export interface RespostaAuditoriaPaginada {
  registros: RegistroAuditoria[];
  total: number;
  pagina: number;
  tamanhoPagina: number;
  totalPaginas: number;
}

export function listarLogsAuditoria(
  filtros: FiltrosConsultaAuditoria,
): Promise<RespostaAuditoriaPaginada> {
  const params = new URLSearchParams();

  if (filtros.usuarioId && filtros.usuarioId !== 'TODOS') {
    params.set('usuarioId', filtros.usuarioId);
  }
  if (filtros.busca?.trim()) params.set('busca', filtros.busca.trim());
  if (filtros.dataInicial) params.set('dataInicial', filtros.dataInicial);
  if (filtros.dataFinal) params.set('dataFinal', filtros.dataFinal);
  if (filtros.evento && filtros.evento !== 'TODOS') params.set('evento', filtros.evento);
  if (filtros.resultado && filtros.resultado !== 'TODOS') {
    params.set('resultado', filtros.resultado);
  }
  if (filtros.pagina) params.set('pagina', String(filtros.pagina));
  if (filtros.tamanhoPagina) params.set('tamanhoPagina', String(filtros.tamanhoPagina));

  const query = params.toString();
  return api.get<RespostaAuditoriaPaginada>(
    `/auditoria/getall-logs${query ? `?${query}` : ''}`,
  );
}
