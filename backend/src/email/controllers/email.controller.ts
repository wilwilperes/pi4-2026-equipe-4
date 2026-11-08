import { Body, Controller, Inject, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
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
  @ApiOperation({ summary: 'Dispatch a standard test email through the background queue' })
  @ApiResponse({ status: 200, description: 'Test email enqueued successfully' })
  async sendTestEmail(
    @Body() dto: TestEmailDto,
  ): Promise<Response<EmailDispatchResult>> {
    const result = await this.emailService.sendTestMail(dto.to);
    return Response.Ok(result, 'Test email queued successfully');
  }
}
