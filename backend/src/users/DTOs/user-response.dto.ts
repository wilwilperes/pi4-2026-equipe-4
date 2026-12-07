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

  @ApiProperty({ nullable: true })
  fotoUrl: string | null;

  @ApiProperty()
  criadoEm: Date;

  static fromUser(user: {
    id: string;
    nome: string;
    email: string;
    funcoes: Funcao[];
    ativo: boolean;
    fotoUrl?: string | null;
    criadoEm: Date;
  }): UserResponse {
    const response = new UserResponse();
    response.id = user.id;
    response.nome = user.nome;
    response.email = user.email;
    response.funcoes = user.funcoes;
    response.ativo = user.ativo;
    response.fotoUrl = user.fotoUrl ?? null;
    response.criadoEm = user.criadoEm;
    return response;
  }
}
