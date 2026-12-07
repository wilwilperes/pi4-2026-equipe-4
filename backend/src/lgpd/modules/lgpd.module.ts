import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/modules/prisma.module.js';
import { PatientsModule } from '../../patients/modules/patients.module.js';
import { ProfessionalsModule } from '../../professionals/modules/professionals.module.js';
import { UsersModule } from '../../users/modules/users.module.js';
import { LgpdController } from '../controllers/lgpd.controller.js';
import { LGPD_REPOSITORY_TOKEN } from '../interfaces/lgpd.repository.interface.js';
import { LGPD_SERVICE_TOKEN } from '../interfaces/lgpd.service.interface.js';
import { LgpdRepository } from '../repositories/lgpd.repository.js';
import { LgpdService } from '../services/lgpd.service.js';

@Module({
  imports: [PrismaModule, UsersModule, PatientsModule, ProfessionalsModule],
  controllers: [LgpdController],
  providers: [
    { provide: LGPD_REPOSITORY_TOKEN, useClass: LgpdRepository },
    { provide: LGPD_SERVICE_TOKEN, useClass: LgpdService },
  ],
})
export class LgpdModule {}
