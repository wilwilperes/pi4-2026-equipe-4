import type { TipoTitularLgpd, StatusSolicitacaoLgpd } from '@prisma/client';
import type { CreateLgpdRequestDto } from '../DTOs/create-lgpd-request.dto.js';
import type {
  SolicitacaoLgpdResponse,
  TitularDataResponse,
} from '../DTOs/lgpd-response.dto.js';
import type { Response } from '../../commons/response/response.js';

export const LGPD_SERVICE_TOKEN = Symbol('ILgpdService');

export interface ILgpdService {
  localizarTitular(
    id: string,
    tipoTitular: TipoTitularLgpd,
  ): Promise<Response<TitularDataResponse>>;

  criarSolicitacao(
    dto: CreateLgpdRequestDto,
    solicitanteId: string,
  ): Promise<Response<SolicitacaoLgpdResponse>>;

  listarSolicitacoes(
    filtroStatus?: StatusSolicitacaoLgpd,
  ): Promise<Response<SolicitacaoLgpdResponse[]>>;

  concluirSolicitacao(
    solicitacaoId: string,
    adminId: string,
  ): Promise<Response<SolicitacaoLgpdResponse>>;

  indeferirSolicitacao(
    solicitacaoId: string,
    adminId: string,
  ): Promise<Response<SolicitacaoLgpdResponse>>;
}
