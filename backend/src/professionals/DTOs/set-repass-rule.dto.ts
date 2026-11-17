import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsDefined, IsNumber, Max, Min } from 'class-validator';

export class SetRepassRuleDto {
  @ApiProperty({
    example: 60,
    minimum: 0,
    maximum: 100,
    description: 'Percentual padrão do profissional, de 0 a 100.',
  })
  @Transform(({ value, obj }) => value ?? obj?.porcentagemPadrao ?? obj?.percentual_padrao)
  @IsDefined({
    message: 'PERCENTUAL_INVALIDO: percentualPadrao é obrigatório.',
  })
  @Type(() => Number)
  @IsNumber(
    {},
    { message: 'PERCENTUAL_INVALIDO: percentualPadrao deve ser numérico.' },
  )
  @Min(0, {
    message: 'PERCENTUAL_INVALIDO: percentualPadrao deve estar entre 0 e 100.',
  })
  @Max(100, {
    message: 'PERCENTUAL_INVALIDO: percentualPadrao deve estar entre 0 e 100.',
  })
  percentualPadrao: number;

  @ApiProperty({
    example: 50,
    minimum: 0,
    maximum: 100,
    description:
      'Percentual aplicado quando a clínica fornece os insumos, de 0 a 100.',
  })
  @Transform(
    ({ value, obj }) =>
      value ?? obj?.porcentagemComInsumoClinica ?? obj?.percentual_insumos_clinica,
  )
  @IsDefined({
    message:
      'PERCENTUAL_INVALIDO: percentualComInsumoClinica é obrigatório.',
  })
  @Type(() => Number)
  @IsNumber(
    {},
    {
      message:
        'PERCENTUAL_INVALIDO: percentualComInsumoClinica deve ser numérico.',
    },
  )
  @Min(0, {
    message:
      'PERCENTUAL_INVALIDO: percentualComInsumoClinica deve estar entre 0 e 100.',
  })
  @Max(100, {
    message:
      'PERCENTUAL_INVALIDO: percentualComInsumoClinica deve estar entre 0 e 100.',
  })
  percentualComInsumoClinica: number;
}
