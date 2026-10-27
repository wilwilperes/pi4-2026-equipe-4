import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsMongoId,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class BankDetailsDto {
  @ApiPropertyOptional({ example: 'Banco do Brasil' })
  @IsOptional()
  @IsString()
  banco?: string;

  @ApiPropertyOptional({ example: '1234-5' })
  @IsOptional()
  @IsString()
  agencia?: string;

  @ApiPropertyOptional({ example: '56789-0' })
  @IsOptional()
  @IsString()
  conta?: string;

  @ApiPropertyOptional({ example: '12345678901' })
  @IsOptional()
  @IsString()
  pix?: string;
}

export class InitialContractDto {
  @ApiProperty({ example: '507f1f77bcf86cd799439013' })
  @IsMongoId({ message: 'ID_INVALIDO: procedimentoId deve ser um ObjectId válido.' })
  @IsNotEmpty()
  procedimentoId: string;

  @ApiProperty({ example: 60, minimum: 0, maximum: 100 })
  @Type(() => Number)
  @IsNumber({}, { message: 'PERCENTUAL_INVALIDO: porcentagemPadrao deve ser numérico.' })
  @Min(0, { message: 'PERCENTUAL_INVALIDO: porcentagemPadrao deve estar entre 0 e 100.' })
  @Max(100, { message: 'PERCENTUAL_INVALIDO: porcentagemPadrao deve estar entre 0 e 100.' })
  porcentagemPadrao: number;

  @ApiProperty({ example: 50, minimum: 0, maximum: 100 })
  @Type(() => Number)
  @IsNumber({}, { message: 'PERCENTUAL_INVALIDO: porcentagemComInsumoClinica deve ser numérico.' })
  @Min(0, { message: 'PERCENTUAL_INVALIDO: porcentagemComInsumoClinica deve estar entre 0 e 100.' })
  @Max(100, { message: 'PERCENTUAL_INVALIDO: porcentagemComInsumoClinica deve estar entre 0 e 100.' })
  porcentagemComInsumoClinica: number;
}

export class CreateProfessionalDto {
  @ApiProperty({ example: 'Dra. Juliana Mendes' })
  @IsString()
  @IsNotEmpty({ message: 'O nome do profissional é obrigatório.' })
  nome: string;

  @ApiProperty({ example: 'juliana.mendes@clinica.com' })
  @IsEmail({}, { message: 'Informe um email válido.' })
  email: string;

  @ApiProperty({ example: 'CRO-CE 10201' })
  @IsString()
  @IsNotEmpty({ message: 'O CRO do profissional é obrigatório.' })
  cro: string;

  @ApiProperty({ example: ['Ortodontia'], type: [String] })
  @IsArray({ message: 'Especialidades deve ser uma lista de textos.' })
  @ArrayMinSize(1, { message: 'Informe ao menos uma especialidade.' })
  @IsString({ each: true, message: 'Cada especialidade deve ser um texto válido.' })
  especialidade: string[];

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
