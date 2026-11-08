import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty } from 'class-validator';

export class TestEmailDto {
  @ApiProperty({ example: 'destination@example.com' })
  @IsEmail()
  @IsNotEmpty()
  to: string;
}
