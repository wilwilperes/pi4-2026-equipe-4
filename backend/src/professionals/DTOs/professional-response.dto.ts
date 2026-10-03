import { ApiProperty } from '@nestjs/swagger';

export class ProfessionalResponse {
  @ApiProperty({ example: '507f1f77bcf86cd799439012' })
  id: string;

  @ApiProperty({ example: 'Dr. João Souza' })
  nome: string;

  @ApiProperty({ example: 'CRO/SP 123456' })
  cro: string;

  @ApiProperty({ example: 'Cardiologia' })
  especialidade: string;

  @ApiProperty({ example: true })
  ativo: boolean;

  static fromProfessional(professional: {
    id: string;
    nome: string;
    cro: string;
    especialidade: string;
    ativo: boolean;
  }): ProfessionalResponse {
    const response = new ProfessionalResponse();
    response.id = professional.id;
    response.nome = professional.nome;
    response.cro = professional.cro;
    response.especialidade = professional.especialidade;
    response.ativo = professional.ativo;
    return response;
  }
}
