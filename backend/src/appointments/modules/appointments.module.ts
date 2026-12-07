import { Module } from '@nestjs/common';
import { PrismaModule } from '../../prisma/modules/prisma.module.js';
import { ProceduresModule } from '../../procedures/modules/procedures.module.js';
import { ProfessionalsModule } from '../../professionals/modules/professionals.module.js';
import { PatientsModule } from '../../patients/modules/patients.module.js';
import { AppointmentsController } from '../controllers/appointments.controller.js';
import { ServicesController } from '../controllers/services.controller.js';
import { PayoutsController } from '../controllers/payouts.controller.js';
import { ReportsController } from '../controllers/reports.controller.js';
import { AppointmentRepository } from '../repositories/appointment.repository.js';
import { AppointmentService } from '../services/appointment.service.js';
import { APPOINTMENT_REPOSITORY_TOKEN } from '../interfaces/appointment.repository.interface.js';
import { APPOINTMENT_SERVICE_TOKEN } from '../interfaces/appointment.service.interface.js';
import { UsersModule } from '../../users/modules/users.module.js';

@Module({
  imports: [
    PrismaModule,
    UsersModule,
    ProfessionalsModule,
    ProceduresModule,
    PatientsModule,
  ],
  controllers: [AppointmentsController, ServicesController, PayoutsController, ReportsController],
  providers: [
    { provide: APPOINTMENT_SERVICE_TOKEN, useClass: AppointmentService },
    { provide: APPOINTMENT_REPOSITORY_TOKEN, useClass: AppointmentRepository },
  ],
  exports: [APPOINTMENT_REPOSITORY_TOKEN, APPOINTMENT_SERVICE_TOKEN],
})
export class AppointmentsModule {}
