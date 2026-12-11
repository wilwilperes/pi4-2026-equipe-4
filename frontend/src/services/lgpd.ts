import { api } from './api';

export type TipoTitularLgpd = 'PACIENTE' | 'PROFISSIONAL' | 'USUARIO';
export type TipoSolicitacaoLgpd = 'EXPORTACAO' | 'CORRECAO' | 'ELIMINACAO' | 'ANONIMIZACAO';
export type StatusSolicitacaoLgpd = 'PENDENTE' | 'CONCLUIDA' | 'INDEFERIDA';

export interface SolicitacaoLgpd {
  id: string;
  tipoTitular: TipoTitularLgpd;
  titularId: string;
  tipo: TipoSolicitacaoLgpd;
  status: StatusSolicitacaoLgpd;
  criadoEm: string;
  concluidoEm: string | null;
  resultado: string | null;
}

export interface TitularLgpd {
  id: string;
  tipo: TipoTitularLgpd;
  nome: string;
  cpf: string | null;
  email: string | null;
  cro: string | null;
  fotoUrl: string | null;
  anonimizado: boolean;
  servicosCount: number;
}

export interface DadosNovaSolicitacaoLgpd {
  titularId: string;
  tipoTitular: TipoTitularLgpd;
  tipo: TipoSolicitacaoLgpd;
}

export function listarSolicitacoesLgpd(status?: StatusSolicitacaoLgpd): Promise<SolicitacaoLgpd[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  return api.get<SolicitacaoLgpd[]>(`/lgpd/getall-solicitacoes${query}`);
}

export function buscarTitularLgpd(tipo: TipoTitularLgpd, id: string): Promise<TitularLgpd> {
  return api.get<TitularLgpd>(`/lgpd/get-titular/${tipo}/${id}`);
}

export function criarSolicitacaoLgpd(dados: DadosNovaSolicitacaoLgpd): Promise<SolicitacaoLgpd> {
  return api.post<SolicitacaoLgpd>('/lgpd/create-solicitacao', dados);
}

export function concluirSolicitacaoLgpd(id: string): Promise<SolicitacaoLgpd> {
  return api.patch<SolicitacaoLgpd>(`/lgpd/concluir-solicitacao/${id}`);
}

export function indeferirSolicitacaoLgpd(id: string): Promise<SolicitacaoLgpd> {
  return api.patch<SolicitacaoLgpd>(`/lgpd/indeferir-solicitacao/${id}`);
}
