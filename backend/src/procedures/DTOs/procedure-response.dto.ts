import { ApiProperty } from '@nestjs/swagger';

export class ProcedureResponse {
  @ApiProperty({ example: '507f1f77bcf86cd799439013' })
  id: string;

  @ApiProperty({ example: 'Eletrocardiograma' })
  nome: string;

  @ApiProperty({ example: 'ECG de repouso' })
  descricao: string;

  @ApiProperty({ example: 150.0 })
  valorBase: number;

  @ApiProperty({ example: true })
  ativo: boolean;

  static fromProcedure(procedure: {
    id: string;
    nome: string;
    descricao: string;
    valorBase: number;
    ativo: boolean;
  }): ProcedureResponse {
    const response = new ProcedureResponse();
    response.id = procedure.id;
    response.nome = procedure.nome;
    response.descricao = procedure.descricao;
    response.valorBase = procedure.valorBase;
    response.ativo = procedure.ativo;
    return response;
  }
}
