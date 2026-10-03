import { ApiProperty } from '@nestjs/swagger';
import { Funcao } from '@prisma/client';
import {
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'João Souza' })
  @IsString()
  @IsNotEmpty()
  nome: string;

  @ApiProperty({ example: 'joao@integrare.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'senha123' })
  @IsString()
  @IsNotEmpty()
  senha: string;

  @ApiProperty({ enum: Funcao, isArray: true, example: [Funcao.ATENDENTE] })
  @IsArray()
  @ArrayNotEmpty()
  @IsEnum(Funcao, { each: true })
  funcoes: Funcao[];
}
