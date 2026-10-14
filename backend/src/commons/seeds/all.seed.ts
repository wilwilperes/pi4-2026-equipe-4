import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seedAdmin } from './admin.seed.ts';
import { seedUsers } from './users.seed.ts';
import { seedProcedures } from './procedures.seed.ts';
import { seedPatients } from './patients.seed.ts';
import { seedProfessionals } from './professionals.seed.ts';
import { seedAppointments } from './appointments.seed.ts';

async function main(): Promise<void> {
  const prisma = new PrismaClient();

  try {
    console.log('[seed:all] Iniciando carga inicial da Clínica Integrare...');
    console.warn(
      '[seed:all] Compatibilidade: os códigos da planilha (U01, PROF01, etc.) são convertidos em ObjectIds determinísticos.',
    );
    console.warn(
      '[seed:all] Compatibilidade: CCONVENIO é normalizado para CONVENIO e espaços extras em códigos são removidos.',
    );

    await seedAdmin(prisma);
    await seedUsers(prisma);
    await seedProcedures(prisma);
    await seedPatients(prisma);
    await seedProfessionals(prisma);
    await seedAppointments(prisma);

    console.log('[seed:all] Carga inicial concluída com sucesso.');
  } finally {
    await prisma.$disconnect();
  }
}

try {
  await main();
} catch (error) {
  console.error('[seed:all] Erro ao executar a carga inicial:', error);
  process.exitCode = 1;
}
