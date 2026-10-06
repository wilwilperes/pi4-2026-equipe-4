import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/modules/prisma.module.js';
import { UsersModule } from '../../users/modules/users.module.js';
import { ProceduresController } from '../controllers/procedures.controller.js';
import { ProcedureRepository } from '../repositories/procedure.repository.js';
import { ProcedureService } from '../services/procedure.service.js';
import { PROCEDURE_REPOSITORY_TOKEN } from '../interfaces/procedure.repository.interface.js';
import { PROCEDURE_SERVICE_TOKEN } from '../interfaces/procedure.service.interface.js';

@Module({
  imports: [PrismaModule, UsersModule],
  controllers: [ProceduresController],
  providers: [
    { provide: PROCEDURE_SERVICE_TOKEN, useClass: ProcedureService },
    { provide: PROCEDURE_REPOSITORY_TOKEN, useClass: ProcedureRepository },
  ],
  exports: [PROCEDURE_REPOSITORY_TOKEN],
})
export class ProceduresModule {}
