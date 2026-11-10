import { ApiPropertyOptional } from '@nestjs/swagger';
import { StatusRepasse } from '@prisma/client';
import { IsEnum, IsMongoId, IsOptional, Matches } from 'class-validator';

export class AppointmentHistoryQueryDto {
  @ApiPropertyOptional({ example: '01/11/2026', description: 'Data inicial inclusiva, no formato DD/MM/AAAA.' })
  @IsOptional()
  @Matches(/^\d{2}\/\d{2}\/\d{4}$/, { message: 'DATA_INVALIDA: inicio deve usar o formato DD/MM/AAAA.' })
  inicio?: string;

  @ApiPropertyOptional({ example: '30/11/2026', description: 'Data final inclusiva, no formato DD/MM/AAAA.' })
  @IsOptional()
  @Matches(/^\d{2}\/\d{2}\/\d{4}$/, { message: 'DATA_INVALIDA: fim deve usar o formato DD/MM/AAAA.' })
  fim?: string;

  @ApiPropertyOptional({ example: '507f1f77bcf86cd799439012', description: 'Filtrar por ObjectId do profissional.' })
  @IsOptional()
  @IsMongoId({ message: 'PROFISSIONAL_ID_INVALIDO: informe um ObjectId válido.' })
  profissionalId?: string;

  @ApiPropertyOptional({ example: '507f1f77bcf86cd799439013', description: 'Filtrar por ObjectId do procedimento.' })
  @IsOptional()
  @IsMongoId({ message: 'PROCEDIMENTO_ID_INVALIDO: informe um ObjectId válido.' })
  procedimentoId?: string;

  @ApiPropertyOptional({ enum: StatusRepasse, example: StatusRepasse.PENDENTE })
  @IsOptional()
  @IsEnum(StatusRepasse, { message: 'STATUS_REPASSE_INVALIDO: statusRepasse inválido.' })
  statusRepasse?: StatusRepasse;
}
