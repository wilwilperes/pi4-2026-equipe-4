import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsMongoId } from 'class-validator';
import { TipoSolicitacaoLgpd, TipoTitularLgpd } from '@prisma/client';

export class CreateLgpdRequestDto {
  @ApiProperty({ example: '67d9d0c0e6f6b9c2a1234567' })
  @IsMongoId()
  titularId: string;

  @ApiProperty({ enum: TipoTitularLgpd, example: 'PACIENTE' })
  @IsEnum(TipoTitularLgpd)
  tipoTitular: TipoTitularLgpd;

  @ApiProperty({ enum: TipoSolicitacaoLgpd, example: 'EXPORTACAO' })
  @IsEnum(TipoSolicitacaoLgpd)
  tipo: TipoSolicitacaoLgpd;
}
