import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from '../../commons/response/response.js';
import { TestEmailDto } from '../DTOs/test-email.dto.js';
import {
  EMAIL_SERVICE_TOKEN,
  type EmailDispatchResult,
  type IEmailService,
} from '../interfaces/email.service.interface.js';

@ApiTags('Email')
@Controller('email')
export class EmailController {
  constructor(
    @Inject(EMAIL_SERVICE_TOKEN)
    private readonly emailService: IEmailService,
  ) {}

  @Post('test')
  @ApiResponse({ status: 201, description: 'E-mail de teste enfileirado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Endereço de e-mail inválido.' })
  async sendTestEmail(
    @Body() dto: TestEmailDto,
  ): Promise<Response<EmailDispatchResult>> {
    const result = await this.emailService.sendTestMail(dto.to);
    return Response.Ok(result, 'Test email queued successfully');
  }
}
