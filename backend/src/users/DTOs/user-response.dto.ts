import { ApiProperty } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';

export class UserResponse {
  @ApiProperty()
  id: string;

  @ApiProperty()
  nome: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ enum: Funcao, isArray: true })
  funcoes: Funcao[];

  @ApiProperty()
  ativo: boolean;

  @ApiProperty()
  criadoEm: Date;

  static fromUser(user: {
    id: string;
    nome: string;
    email: string;
    funcoes: Funcao[];
    ativo: boolean;
    criadoEm: Date;
  }): UserResponse {
    const response = new UserResponse();
    response.id = user.id;
    response.nome = user.nome;
    response.email = user.email;
    response.funcoes = user.funcoes;
    response.ativo = user.ativo;
    response.criadoEm = user.criadoEm;
    return response;
  }
}
