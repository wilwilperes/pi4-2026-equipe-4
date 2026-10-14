import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { objectIdFromCode } from '../seeds/seed-helpers.ts';
import { usersData } from '../seeds/users.seed.ts';

export async function cleanupUsers(prisma: PrismaClient): Promise<void> {
  const ids = usersData.map((row) => objectIdFromCode('usuario', row._id));

  const { count } = await prisma.usuario.deleteMany({
    where: { id: { in: ids } },
  });

  console.log(`[cleanup:users] ${count} usuários removidos.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await cleanupUsers(prisma);
  } catch (error) {
    console.error('[cleanup:users] Erro ao executar a limpeza:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
