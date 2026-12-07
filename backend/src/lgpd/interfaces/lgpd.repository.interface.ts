import type {
  LogAuditoria,
  Paciente,
  Profissional,
  SolicitacaoLgpd,
  StatusSolicitacaoLgpd,
  TipoSolicitacaoLgpd,
  TipoTitularLgpd,
  Usuario,
} from '@prisma/client';

export const LGPD_REPOSITORY_TOKEN = Symbol('ILgpdRepository');

export interface CreateSolicitacaoData {
  tipoTitular: TipoTitularLgpd;
  pacienteId?: string;
  profissionalId?: string;
  usuarioId?: string;
  tipo: TipoSolicitacaoLgpd;
  solicitanteId: string;
}

export interface CreateLogAuditoriaData {
  usuarioId: string;
  acao: string;
  registroTipo?: string;
  registroId?: string;
  detalhes?: string;
}

export interface TitularComServicos {
  titular: Paciente | Profissional | Usuario;
  servicosCount: number;
}

export interface ILgpdRepository {
  findPacienteWithServicosCount(id: string): Promise<TitularComServicos | null>;
  findProfissionalWithServicosCount(id: string): Promise<TitularComServicos | null>;
  findUsuarioWithServicosCount(id: string): Promise<TitularComServicos | null>;
  createSolicitacao(data: CreateSolicitacaoData): Promise<SolicitacaoLgpd>;
  findSolicitacaoById(id: string): Promise<SolicitacaoLgpd | null>;
  findAllSolicitacoes(filtroStatus?: StatusSolicitacaoLgpd): Promise<SolicitacaoLgpd[]>;
  updateSolicitacaoStatus(
    id: string,
    status: StatusSolicitacaoLgpd,
    resultado?: string,
  ): Promise<SolicitacaoLgpd>;
  anonymizePacienteSnapshots(pacienteId: string): Promise<void>;
  deletePaciente(id: string): Promise<void>;
  deleteProfissional(id: string): Promise<void>;
  deleteUsuario(id: string): Promise<void>;
  createLogAuditoria(data: CreateLogAuditoriaData): Promise<LogAuditoria>;
}
