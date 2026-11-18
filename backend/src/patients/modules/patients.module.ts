import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/modules/prisma.module.js';
import { UsersModule } from '../../users/modules/users.module.js';
import { PatientsController } from '../controllers/patients.controller.js';
import { PATIENT_REPOSITORY_TOKEN } from '../interfaces/patient.repository.interface.js';
import { PATIENT_SERVICE_TOKEN } from '../interfaces/patient.service.interface.js';
import { PatientRepository } from '../repositories/patient.repository.js';
import { PatientService } from '../services/patient.service.js';

@Module({
  imports: [PrismaModule, UsersModule],
  controllers: [PatientsController],
  providers: [
    { provide: PATIENT_SERVICE_TOKEN, useClass: PatientService },
    { provide: PATIENT_REPOSITORY_TOKEN, useClass: PatientRepository },
  ],
  exports: [PATIENT_REPOSITORY_TOKEN, PATIENT_SERVICE_TOKEN],
})
export class PatientsModule {}
