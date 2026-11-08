import { Module } from '@nestjs/common';
import { UsersModule } from '../../users/modules/users.module.js';
import { FinanceController } from '../controllers/finance.controller.js';
import { FINANCE_SERVICE_TOKEN } from '../interfaces/finance.service.interface.js';
import { FinanceService } from '../services/finance.service.js';

@Module({
  imports: [UsersModule],
  controllers: [FinanceController],
  providers: [{ provide: FINANCE_SERVICE_TOKEN, useClass: FinanceService }],
})
export class FinanceModule {}
