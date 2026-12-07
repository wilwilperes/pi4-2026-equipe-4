import 'dotenv/config';
import { PrismaClient, Funcao } from '@prisma/client';
import { genSalt, hash } from 'bcrypt';
import { ensureUploadsDirs } from '../utils/upload.utils.js';

const ADMIN_NOME = process.env.ADMIN_NOME ?? 'Administrador';
export const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@integrare.com';
const ADMIN_SENHA = process.env.ADMIN_SENHA ?? 'admin123';

export async function seedAdmin(prisma: PrismaClient): Promise<void> {
  ensureUploadsDirs();
  const existente = await prisma.usuario.findUnique({
    where: { email: ADMIN_EMAIL },
  });
  if (existente) {
    console.log(
      `[seed:admin] EXISTENTE {email:"${ADMIN_EMAIL}", nome:"${existente.nome}", senha:"(já existente; não redefinida)", ativo:${existente.ativo}, funcoes:${JSON.stringify(existente.funcoes)}, id:"${existente.id}"}`,
    );
    return;
  }

  const salt = await genSalt();
  const senhaHash = await hash(ADMIN_SENHA, salt);

  const created = await prisma.usuario.create({
    data: {
      nome: ADMIN_NOME,
      email: ADMIN_EMAIL,
      senhaHash,
      salt,
      funcoes: [Funcao.ADMIN],
      fotoUrl: '/uploads/defaults/logo-integrare.png',
      ativo: true,
      criadoEm: new Date(),
    },
  });

  console.log(`[seed:admin] CRIADO {email:"${ADMIN_EMAIL}", nome:"${ADMIN_NOME}", senha:"${ADMIN_SENHA}", ativo:true, funcoes:["ADMIN"], id:"${created.id}"}`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await seedAdmin(prisma);
  } catch (error) {
    console.error('[seed:admin] Erro ao executar o seed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
