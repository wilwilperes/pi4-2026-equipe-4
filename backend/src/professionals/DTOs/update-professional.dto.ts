import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { BankDetailsDto, InitialContractDto } from './create-professional.dto.js';

export class UpdateProfessionalDto {
  @ApiPropertyOptional({ example: 'Dra. Juliana Mendes' })
  @IsOptional()
  @IsString()
  nome?: string;

  @ApiPropertyOptional({ example: 'juliana.mendes@clinica.com' })
  @IsOptional()
  @IsEmail({}, { message: 'Informe um email válido.' })
  email?: string;

  @ApiPropertyOptional({ example: 'CRO-CE 10201' })
  @IsOptional()
  @IsString()
  cro?: string;

  @ApiPropertyOptional({ example: ['Ortodontia'], type: [String] })
  @IsOptional()
  @IsArray({ message: 'Especialidades deve ser uma lista de textos.' })
  @ArrayMinSize(1, { message: 'Informe ao menos uma especialidade.' })
  @IsString({ each: true, message: 'Cada especialidade deve ser um texto válido.' })
  especialidade?: string[];

  @ApiPropertyOptional({ type: BankDetailsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => BankDetailsDto)
  dadosBancarios?: BankDetailsDto;

  @ApiPropertyOptional({ type: [InitialContractDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InitialContractDto)
  contratos?: InitialContractDto[];
}
