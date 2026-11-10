import { ApiPropertyOptional } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class UpdateUserDto {
  @ApiPropertyOptional({ example: 'João Souza' })
  @IsOptional()
  @IsString()
  nome?: string;

  @ApiPropertyOptional({ example: 'joao@integrare.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'NovaSenha123' })
  @IsOptional()
  @IsString()
  @MinLength(8, { message: 'A senha deve ter no mínimo 8 caracteres.' })
  senha?: string;

  @ApiPropertyOptional({ enum: Funcao, isArray: true, example: [Funcao.ATENDENTE] })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(Funcao, { each: true })
  funcoes?: Funcao[];

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  ativo?: boolean;
}
