import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { objectIdFromCode } from '../seeds/seed-helpers.ts';
import { patientsData } from '../seeds/patients.seed.ts';

export async function cleanupPatients(prisma: PrismaClient): Promise<void> {
  const ids = patientsData.map((row) => objectIdFromCode('paciente', row._id));

  const { count } = await prisma.paciente.deleteMany({
    where: { id: { in: ids } },
  });

  console.log(`[cleanup:patients] ${count} pacientes removidos.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await cleanupPatients(prisma);
  } catch (error) {
    console.error('[cleanup:patients] Erro ao executar a limpeza:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
