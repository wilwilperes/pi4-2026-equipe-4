import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsMongoId,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

export class GetAuditLogsQueryDto {
  @ApiPropertyOptional({ description: 'Filtrar por ID do usuário ou TODOS' })
  @IsOptional()
  @ValidateIf((_, value) => value !== undefined && value !== '' && value !== 'TODOS')
  @IsMongoId({ message: 'usuarioId deve ser um ObjectId válido.' })
  usuarioId?: string;

  @ApiPropertyOptional({ description: 'Busca por nome, e-mail ou endereço IP' })
  @IsOptional()
  @IsString()
  busca?: string;

  @ApiPropertyOptional({ example: '2026-10-01', description: 'Data inicial no formato YYYY-MM-DD' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dataInicial deve usar o formato YYYY-MM-DD.' })
  dataInicial?: string;

  @ApiPropertyOptional({ example: '2026-10-31', description: 'Data final no formato YYYY-MM-DD' })
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'dataFinal deve usar o formato YYYY-MM-DD.' })
  dataFinal?: string;

  @ApiPropertyOptional({
    example: 'LOGIN',
    description: 'Tipo de evento/ação (ex: LOGIN, LOGOUT, ACESSO_NEGADO, TODOS)',
  })
  @IsOptional()
  @IsString()
  evento?: string;

  @ApiPropertyOptional({
    enum: ['TODOS', 'SUCESSO', 'FALHA'],
    description: 'Resultado da ação',
  })
  @IsOptional()
  @IsIn(['TODOS', 'SUCESSO', 'FALHA'])
  resultado?: 'TODOS' | 'SUCESSO' | 'FALHA';

  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pagina?: number;

  @ApiPropertyOptional({ example: 8, default: 8 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  tamanhoPagina?: number;
}
