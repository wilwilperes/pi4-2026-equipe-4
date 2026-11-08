import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId } from 'class-validator';

export class ReactivateUserParamsDto {
  @ApiProperty({
    example: '507f1f77bcf86cd799439011',
    description: 'Identificador do usuário',
  })
  @IsMongoId({ message: 'id deve ser um ObjectId válido.' })
  id: string;
}
