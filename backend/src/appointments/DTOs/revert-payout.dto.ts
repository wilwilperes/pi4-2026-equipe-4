import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class RevertPayoutDto {
  @ApiProperty({
    example: 'Atendimento cancelado pelo paciente e valor reembolsado',
    description: 'Motivo do estorno do repasse',
    minLength: 5,
  })
  @IsString({ message: 'O motivo deve ser um texto' })
  @IsNotEmpty({ message: 'O motivo do estorno é obrigatório' })
  @MinLength(5, { message: 'O motivo deve ter pelo menos 5 caracteres' })
  motivo: string;
}
