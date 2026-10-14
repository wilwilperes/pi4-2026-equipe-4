import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { cleanupAdmin } from './admin.cleanup.ts';
import { cleanupUsers } from './users.cleanup.ts';
import { cleanupProcedures } from './procedures.cleanup.ts';
import { cleanupPatients } from './patients.cleanup.ts';
import { cleanupProfessionals } from './professionals.cleanup.ts';
import { cleanupAppointments } from './appointments.cleanup.ts';

async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    console.log('[cleanup:all] Iniciando remoção dos dados de teste...');

    await cleanupAppointments(prisma);
    await cleanupProfessionals(prisma);
    await cleanupPatients(prisma);
    await cleanupProcedures(prisma);
    await cleanupUsers(prisma);
    await cleanupAdmin(prisma);

    console.log('[cleanup:all] Dados de teste removidos com sucesso.');
  } finally {
    await prisma.$disconnect();
  }
}

try {
  await main();
} catch (error) {
  console.error('[cleanup:all] Erro ao executar a limpeza:', error);
  process.exitCode = 1;
}
