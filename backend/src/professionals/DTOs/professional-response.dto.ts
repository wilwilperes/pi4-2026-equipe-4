import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProfessionalResponse {
  @ApiProperty({ example: '507f1f77bcf86cd799439012' })
  id: string;

  @ApiProperty({ example: 'Dr. João Souza' })
  nome: string;

  @ApiPropertyOptional({ example: 'joao.souza@clinica.com' })
  email?: string;

  @ApiProperty({ example: 'CRO/SP 123456' })
  cro: string;

  @ApiProperty({ example: ['Cardiologia'], type: [String] })
  especialidade: string[];

  @ApiProperty({ example: true })
  ativo: boolean;

  @ApiPropertyOptional({ example: '/uploads/prof_123.jpg', nullable: true })
  fotoUrl?: string | null;

  @ApiPropertyOptional({
    example: {
      banco: 'Banco do Brasil',
      agencia: '1234-5',
      conta: '56789-0',
      pix: '12345678901',
    },
  })
  dadosBancarios?: {
    banco?: string | null;
    agencia?: string | null;
    conta?: string | null;
    pix?: string | null;
  } | null;

  @ApiPropertyOptional({
    example: [
      {
        procedimentoId: '507f1f77bcf86cd799439013',
        porcentagemPadrao: 60,
        porcentagemComInsumoClinica: 50,
      },
    ],
  })
  contratos?: {
    procedimentoId: string;
    porcentagemPadrao: number;
    porcentagemComInsumoClinica: number;
  }[];

  static fromProfessional(professional: {
    id: string;
    nome: string;
    email?: string;
    cro: string;
    especialidade: string[] | string;
    ativo: boolean;
    fotoUrl?: string | null;
    dadosBancarios?: {
      banco?: string | null;
      agencia?: string | null;
      conta?: string | null;
      pix?: string | null;
    } | null;
    contratos?: {
      procedimentoId: string;
      porcentagemPadrao: number;
      porcentagemComInsumoClinica: number;
    }[];
  }): ProfessionalResponse {
    const response = new ProfessionalResponse();
    response.id = professional.id;
    response.nome = professional.nome;
    response.email = professional.email;
    response.cro = professional.cro;
    response.especialidade = Array.isArray(professional.especialidade)
      ? professional.especialidade
      : [professional.especialidade];
    response.ativo = professional.ativo;
    response.fotoUrl = professional.fotoUrl ?? null;
    response.dadosBancarios = professional.dadosBancarios ?? null;
    response.contratos = professional.contratos ?? [];
    return response;
  }
}
