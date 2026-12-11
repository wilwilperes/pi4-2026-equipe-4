import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  IsArray,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class SendDentistReportsDto {
  @ApiProperty({
    example: '01/09/2026',
    description: 'Data de início do período no formato DD/MM/AAAA',
  })
  @IsString()
  @IsNotEmpty({ message: 'inicio é obrigatório' })
  inicio: string;

  @ApiProperty({
    example: '30/09/2026',
    description: 'Data final do período no formato DD/MM/AAAA',
  })
  @IsString()
  @IsNotEmpty({ message: 'fim é obrigatório' })
  fim: string;

  @ApiPropertyOptional({
    example: '507f1f77bcf86cd799439012',
    description:
      'ObjectId opcional de um profissional específico (mantido por compatibilidade; prefira profissionalIds)',
  })
  @IsOptional()
  @IsString()
  profissionalId?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['507f1f77bcf86cd799439012', '507f1f77bcf86cd799439013'],
    description:
      'ObjectIds dos dentistas selecionados pelo Administrador. Se omitido, todos os dentistas ativos são avaliados.',
  })
  @IsOptional()
  @IsArray({ message: 'profissionalIds deve ser uma lista.' })
  @ArrayNotEmpty({ message: 'Selecione ao menos um dentista.' })
  @IsMongoId({ each: true, message: 'profissionalIds deve conter apenas ObjectIds válidos.' })
  profissionalIds?: string[];
}

export interface DentistReportPendingItem {
  profissionalId: string;
  nome: string;
  motivo: string;
  registradoEm: string;
}

export interface DentistReportSentItem {
  profissionalId: string;
  nome: string;
  destinatario: string;
  enviadoEm: string;
}

export interface DentistReportSummaryResult {
  periodo: {
    inicio: string;
    fim: string;
  };
  totalProfissionaisAvaliados: number;
  enviadosComSucesso: number;
  ignoradosSemServicos: number;
  ignoradosInativos: number;
  enviados: DentistReportSentItem[];
  pendenciasSemEmail: DentistReportPendingItem[];
}

export interface DentistEmailPendencyItem {
  profissionalId: string;
  nome: string;
  cro: string;
  motivo: string;
  ultimaPendenciaEm: string | null;
}
