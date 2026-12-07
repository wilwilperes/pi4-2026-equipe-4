import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, IsOptional, Matches } from 'class-validator';

export class FinancialReportQueryDto {
  @ApiProperty({ example: '01/11/2026', description: 'Data inicial inclusiva no formato DD/MM/AAAA.' })
  @IsNotEmpty({ message: 'inicio é obrigatório' })
  @Matches(/^\d{2}\/\d{2}\/\d{4}$/, { message: 'DATA_INVALIDA: inicio deve usar o formato DD/MM/AAAA.' })
  inicio: string;

  @ApiProperty({ example: '30/11/2026', description: 'Data final inclusiva no formato DD/MM/AAAA.' })
  @IsNotEmpty({ message: 'fim é obrigatório' })
  @Matches(/^\d{2}\/\d{2}\/\d{4}$/, { message: 'DATA_INVALIDA: fim deve usar o formato DD/MM/AAAA.' })
  fim: string;

  @ApiPropertyOptional({ example: '507f1f77bcf86cd799439012', description: 'Filtrar por ObjectId do profissional.' })
  @IsOptional()
  @IsMongoId({ message: 'PROFISSIONAL_ID_INVALIDO: informe um ObjectId válido.' })
  profissionalId?: string;
}
