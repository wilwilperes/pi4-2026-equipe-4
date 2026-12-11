import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId, IsNotEmpty, Matches } from 'class-validator';

export class DailyClosingQueryDto {
  @ApiProperty({ example: '10/11/2026', description: 'Data do fechamento no formato DD/MM/AAAA.' })
  @IsNotEmpty({ message: 'data é obrigatória' })
  @Matches(/^\d{2}\/\d{2}\/\d{4}$/, { message: 'DATA_INVALIDA: data deve usar o formato DD/MM/AAAA.' })
  data: string;

  @ApiProperty({ example: '507f1f77bcf86cd799439012', description: 'ObjectId do dentista.' })
  @IsNotEmpty({ message: 'profissionalId é obrigatório' })
  @IsMongoId({ message: 'PROFISSIONAL_ID_INVALIDO: informe um ObjectId válido.' })
  profissionalId: string;
}
