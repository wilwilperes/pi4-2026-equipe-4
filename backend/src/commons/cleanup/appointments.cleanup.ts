import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { objectIdFromCode } from '../seeds/seed-helpers.ts';
import { appointmentsData } from '../seeds/appointments.seed.ts';

export async function cleanupAppointments(prisma: PrismaClient): Promise<void> {
  const ids = appointmentsData.map((row) => objectIdFromCode('servico', row._id));

  const { count } = await prisma.servicoRealizado.deleteMany({
    where: { id: { in: ids } },
  });

  console.log(`[cleanup:appointments] ${count} serviços realizados removidos.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await cleanupAppointments(prisma);
  } catch (error) {
    console.error('[cleanup:appointments] Erro ao executar a limpeza:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
