import { Global, Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from '../../prisma/modules/prisma.module.js';
import { UsersModule } from '../../users/modules/users.module.js';
import { AuditController } from '../controllers/audit.controller.js';
import { AUDIT_REPOSITORY_TOKEN } from '../interfaces/audit.repository.interface.js';
import { AUDIT_SERVICE_TOKEN } from '../interfaces/audit.service.interface.js';
import { AuditRepository } from '../repositories/audit.repository.js';
import { AuditService } from '../services/audit.service.js';

@Global()
@Module({
  imports: [PrismaModule, forwardRef(() => UsersModule)],
  controllers: [AuditController],
  providers: [
    { provide: AUDIT_REPOSITORY_TOKEN, useClass: AuditRepository },
    { provide: AUDIT_SERVICE_TOKEN, useClass: AuditService },
  ],
  exports: [AUDIT_SERVICE_TOKEN],
})
export class AuditModule {}
