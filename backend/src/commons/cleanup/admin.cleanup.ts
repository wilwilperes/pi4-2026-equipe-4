import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { ADMIN_EMAIL } from '../seeds/admin.seed.ts';

export async function cleanupAdmin(prisma: PrismaClient): Promise<void> {
  const { count } = await prisma.usuario.deleteMany({
    where: { email: ADMIN_EMAIL },
  });

  console.log(`[cleanup:admin] ${count} usuário(s) admin removido(s).`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await cleanupAdmin(prisma);
  } catch (error) {
    console.error('[cleanup:admin] Erro ao executar a limpeza:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
