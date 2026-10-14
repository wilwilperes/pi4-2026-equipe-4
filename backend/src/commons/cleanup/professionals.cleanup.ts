import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { objectIdFromCode } from '../seeds/seed-helpers.ts';
import { professionalsData } from '../seeds/professionals.seed.ts';

export async function cleanupProfessionals(prisma: PrismaClient): Promise<void> {
  const ids = professionalsData.map((row) =>
    objectIdFromCode('profissional', row._id),
  );

  const { count } = await prisma.profissional.deleteMany({
    where: { id: { in: ids } },
  });

  console.log(`[cleanup:professionals] ${count} profissionais removidos.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await cleanupProfessionals(prisma);
  } catch (error) {
    console.error('[cleanup:professionals] Erro ao executar a limpeza:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
