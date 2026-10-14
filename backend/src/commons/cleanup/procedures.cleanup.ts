import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { objectIdFromCode } from '../seeds/seed-helpers.ts';
import { proceduresData } from '../seeds/procedures.seed.ts';

export async function cleanupProcedures(prisma: PrismaClient): Promise<void> {
  const ids = proceduresData.map((row) => objectIdFromCode('procedimento', row._id));

  const { count } = await prisma.procedimento.deleteMany({
    where: { id: { in: ids } },
  });

  console.log(`[cleanup:procedures] ${count} procedimentos removidos.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await cleanupProcedures(prisma);
  } catch (error) {
    console.error('[cleanup:procedures] Erro ao executar a limpeza:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
