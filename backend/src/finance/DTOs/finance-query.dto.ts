import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StatusRepasse } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class DateRangeQuery {
  @ApiPropertyOptional({ example: '01/11/2026', description: 'DD/MM/AAAA' })
  @IsOptional()
  @IsString()
  inicio?: string;

  @ApiPropertyOptional({ example: '30/11/2026', description: 'DD/MM/AAAA' })
  @IsOptional()
  @IsString()
  fim?: string;
}

export class ListServicesQuery extends DateRangeQuery {
  @ApiPropertyOptional({ example: '507f1f77bcf86cd799439012' })
  @IsOptional()
  @IsString()
  profissionalId?: string;

  @ApiPropertyOptional({ example: '507f1f77bcf86cd799439013' })
  @IsOptional()
  @IsString()
  procedimentoId?: string;

  @ApiPropertyOptional({ enum: StatusRepasse, example: 'PENDENTE' })
  @IsOptional()
  @IsEnum(StatusRepasse, { message: 'statusRepasse inválido' })
  statusRepasse?: StatusRepasse;
}

export class ProfessionalServicesQuery extends DateRangeQuery {
  @ApiPropertyOptional({ enum: StatusRepasse, example: 'PENDENTE' })
  @IsOptional()
  @IsEnum(StatusRepasse, { message: 'statusRepasse inválido' })
  statusRepasse?: StatusRepasse;
}

export class PendingTransfersQuery extends DateRangeQuery {
  @ApiPropertyOptional({ example: '507f1f77bcf86cd799439012' })
  @IsOptional()
  @IsString()
  profissionalId?: string;
}

export class FinancialReportQuery {
  @ApiProperty({ example: '01/11/2026', description: 'DD/MM/AAAA' })
  @IsString()
  @IsNotEmpty({ message: 'inicio é obrigatório' })
  inicio: string;

  @ApiProperty({ example: '30/11/2026', description: 'DD/MM/AAAA' })
  @IsString()
  @IsNotEmpty({ message: 'fim é obrigatório' })
  fim: string;

  @ApiPropertyOptional({ example: '507f1f77bcf86cd799439012' })
  @IsOptional()
  @IsString()
  profissionalId?: string;
}

export class PayTransferDto {
  @ApiPropertyOptional({
    example: '15/11/2026',
    description: 'DD/MM/AAAA. Se omitida, usa a data atual.',
  })
  @IsOptional()
  @IsString()
  dataRepasse?: string;
}
