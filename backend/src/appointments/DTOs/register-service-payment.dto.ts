import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FormaPagamento } from '@prisma/client';
import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, Matches, Min } from 'class-validator';

export class RegisterServicePaymentDto {
  @ApiProperty({ example: 200.0, minimum: 0.01, description: 'Valor sendo pago nesta etapa pelo paciente.' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Valor pago inválido' })
  @Min(0.01, { message: 'Valor pago deve ser maior que zero' })
  valorPago: number;

  @ApiProperty({ enum: FormaPagamento, example: FormaPagamento.PIX })
  @IsEnum(FormaPagamento, { message: 'Forma de pagamento inválida' })
  formaPagamento: FormaPagamento;

  @ApiPropertyOptional({ example: '28/11/2026', description: 'Data do pagamento no formato DD/MM/AAAA. Se omitida, usa a data atual.' })
  @IsOptional()
  @IsString()
  @Matches(/^\d{2}\/\d{2}\/\d{4}$/, {
    message: 'Data de pagamento deve estar no formato DD/MM/AAAA',
  })
  dataPagamento?: string;
}
