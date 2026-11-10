import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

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
    description: 'ObjectId opcional de um profissional específico',
  })
  @IsOptional()
  @IsString()
  profissionalId?: string;
}

export interface DentistReportPendingItem {
  profissionalId: string;
  nome: string;
  motivo: string;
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
  pendenciasSemEmail: DentistReportPendingItem[];
}
