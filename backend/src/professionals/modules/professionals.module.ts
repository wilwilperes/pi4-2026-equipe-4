import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/modules/prisma.module.js';
import { ProceduresModule } from '../../procedures/modules/procedures.module.js';
import { UsersModule } from '../../users/modules/users.module.js';
import { ProfessionalsController } from '../controllers/professionals.controller.js';
import { ProfessionalRepository } from '../repositories/professional.repository.js';
import { ProfessionalService } from '../services/professional.service.js';
import { PROFESSIONAL_REPOSITORY_TOKEN } from '../interfaces/professional.repository.interface.js';
import { PROFESSIONAL_SERVICE_TOKEN } from '../interfaces/professional.service.interface.js';

@Module({
  imports: [PrismaModule, UsersModule, ProceduresModule],
  controllers: [ProfessionalsController],
  providers: [
    { provide: PROFESSIONAL_SERVICE_TOKEN, useClass: ProfessionalService },
    {
      provide: PROFESSIONAL_REPOSITORY_TOKEN,
      useClass: ProfessionalRepository,
    },
  ],
  exports: [PROFESSIONAL_REPOSITORY_TOKEN],
})
export class ProfessionalsModule {}
