import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';

export class PatientAppointmentsQueryDto {
  @ApiPropertyOptional({ example: '01/11/2026', description: 'Data inicial inclusiva no formato DD/MM/AAAA.' })
  @IsOptional()
  @Matches(/^\d{2}\/\d{2}\/\d{4}$/, { message: 'DATA_INVALIDA: inicio deve usar o formato DD/MM/AAAA.' })
  inicio?: string;

  @ApiPropertyOptional({ example: '30/11/2026', description: 'Data final inclusiva no formato DD/MM/AAAA.' })
  @IsOptional()
  @Matches(/^\d{2}\/\d{2}\/\d{4}$/, { message: 'DATA_INVALIDA: fim deve usar o formato DD/MM/AAAA.' })
  fim?: string;
}
