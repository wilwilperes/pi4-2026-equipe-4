import { ApiProperty } from '@nestjs/swagger';
import type {
  SolicitacaoLgpd,
  StatusSolicitacaoLgpd,
  TipoSolicitacaoLgpd,
  TipoTitularLgpd,
} from '@prisma/client';

export class TitularDataResponse {
  @ApiProperty({ example: '67d9d0c0e6f6b9c2a1234567' })
  id: string;

  @ApiProperty({ enum: ['PACIENTE', 'PROFISSIONAL', 'USUARIO'] })
  tipo: TipoTitularLgpd;

  @ApiProperty({ example: 'Maria da Silva' })
  nome: string;

  @ApiProperty({ example: '12345678900', nullable: true })
  cpf: string | null;

  @ApiProperty({ example: 'maria@email.com', nullable: true })
  email: string | null;

  @ApiProperty({ example: 'SP-12345', nullable: true })
  cro: string | null;

  @ApiProperty({ example: '/uploads/avatar.jpg', nullable: true })
  fotoUrl: string | null;

  @ApiProperty({ example: false })
  anonimizado: boolean;

  @ApiProperty({ example: 3 })
  servicosCount: number;
}

export class SolicitacaoLgpdResponse {
  @ApiProperty({ example: '67d9d0c0e6f6b9c2a1234567' })
  id: string;

  @ApiProperty({ enum: ['PACIENTE', 'PROFISSIONAL', 'USUARIO'] })
  tipoTitular: TipoTitularLgpd;

  @ApiProperty({ example: '67d9d0c0e6f6b9c2a1234567' })
  titularId: string;

  @ApiProperty({ enum: ['EXPORTACAO', 'CORRECAO', 'ELIMINACAO', 'ANONIMIZACAO'] })
  tipo: TipoSolicitacaoLgpd;

  @ApiProperty({ enum: ['PENDENTE', 'CONCLUIDA', 'INDEFERIDA'] })
  status: StatusSolicitacaoLgpd;

  @ApiProperty({ example: '2026-11-29T13:00:00Z' })
  criadoEm: string;

  @ApiProperty({ example: '2026-11-29T13:05:00Z', nullable: true })
  concluidoEm: string | null;

  @ApiProperty({ example: 'Dados pessoais anonimizados.', nullable: true })
  resultado: string | null;

  static fromSolicitacao(
    s: SolicitacaoLgpd,
    titularId: string,
  ): SolicitacaoLgpdResponse {
    const response = new SolicitacaoLgpdResponse();
    response.id = s.id;
    response.tipoTitular = s.tipoTitular;
    response.titularId = titularId;
    response.tipo = s.tipo;
    response.status = s.status;
    response.criadoEm = s.criadoEm.toISOString();
    response.concluidoEm = s.concluidoEm ? s.concluidoEm.toISOString() : null;
    response.resultado = s.resultado ?? null;
    return response;
  }
}
