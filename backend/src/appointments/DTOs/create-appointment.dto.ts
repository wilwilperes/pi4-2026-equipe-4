import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FormaPagamento, TipoPaciente } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateAppointmentDto {
  @ApiProperty({ example: '10/11/2026', description: 'Data civil do atendimento no formato DD/MM/AAAA.' })
  @IsString()
  @Matches(/^\d{2}\/\d{2}\/\d{4}$/, {
    message: 'Data de atendimento deve estar no formato DD/MM/AAAA',
  })
  dataAtendimento: string;

  @ApiProperty({ enum: TipoPaciente, example: TipoPaciente.PARTICULAR })
  @IsEnum(TipoPaciente)
  pacienteTipo: TipoPaciente;

  @ApiProperty({ enum: FormaPagamento, example: FormaPagamento.PIX })
  @IsEnum(FormaPagamento)
  formaPagamento: FormaPagamento;

  @ApiPropertyOptional({ example: 200.0, minimum: 0.01, description: 'Valor bruto positivo, com no máximo duas casas decimais. Se omitido, usa o valor base do procedimento.' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Valor bruto inválido' })
  @Min(0.01, { message: 'Valor bruto inválido' })
  valorBruto?: number;

  @ApiProperty({ example: 10, minimum: 0, maximum: 100, description: 'Percentual de desconto entre 0 e 100.' })
  @Type(() => Number)
  @IsNumber({}, { message: 'Taxa de desconto inválida' })
  @Min(0, { message: 'Taxa de desconto deve estar entre 0 e 100' })
  @Max(100, { message: 'Taxa de desconto deve estar entre 0 e 100' })
  taxaDesconto: number;

  @ApiProperty({ example: true, description: 'Define se a clínica forneceu os insumos; isso seleciona o percentual de repasse aplicável.' })
  @IsBoolean()
  insumosClinica: boolean;
}
