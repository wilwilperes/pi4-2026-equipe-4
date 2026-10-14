import { ApiProperty } from '@nestjs/swagger';
import { FormaPagamento, TipoPaciente } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateAppointmentDto {
  @ApiProperty({ example: '10/11/2026' })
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

  @ApiProperty({ example: 200.0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Valor bruto inválido' })
  @Min(0.01, { message: 'Valor bruto inválido' })
  valorBruto: number;

  @ApiProperty({ example: 10 })
  @Type(() => Number)
  @IsNumber({}, { message: 'Taxa de desconto inválida' })
  @Min(0, { message: 'Taxa de desconto deve estar entre 0 e 100' })
  @Max(100, { message: 'Taxa de desconto deve estar entre 0 e 100' })
  taxaDesconto: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  insumosClinica: boolean;
}
