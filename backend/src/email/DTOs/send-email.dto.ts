import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import type { EmailJobMetadata } from '../interfaces/email-job.interface.js';

export class SendEmailDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  to: string;

  @ApiProperty({ example: 'Subject notification' })
  @IsString()
  @IsNotEmpty()
  subject: string;

  @ApiPropertyOptional({ example: 'Plain text email body' })
  @IsString()
  @IsOptional()
  text?: string;

  @ApiPropertyOptional({ example: '<p>HTML email body</p>' })
  @IsString()
  @IsOptional()
  html?: string;

  @ApiPropertyOptional({ example: 'sender@example.com' })
  @IsEmail()
  @IsOptional()
  from?: string;

  @ApiPropertyOptional()
  @IsOptional()
  metadata?: EmailJobMetadata;
}
