import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/modules/prisma.module.js';
import { PatientRepository } from '../repositories/patient.repository.js';
import { PATIENT_REPOSITORY_TOKEN } from '../interfaces/patient.repository.interface.js';

@Module({
  imports: [PrismaModule],
  providers: [
    { provide: PATIENT_REPOSITORY_TOKEN, useClass: PatientRepository },
  ],
  exports: [PATIENT_REPOSITORY_TOKEN],
})
export class PatientsModule {}
