import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

export class CreateProcedureDto {
  @ApiProperty({ example: 'Eletrocardiograma' })
  @IsString()
  @IsNotEmpty()
  nome: string;

  @ApiProperty({ example: 'ECG de repouso' })
  @IsString()
  @IsNotEmpty()
  descricao: string;

  @ApiProperty({ example: 150.0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Valor base inválido' })
  @Min(0.01, { message: 'Valor base inválido' })
  valorBase: number;
}
