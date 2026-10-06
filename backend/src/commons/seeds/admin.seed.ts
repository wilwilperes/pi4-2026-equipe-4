import 'dotenv/config';
import { PrismaClient, Funcao } from '@prisma/client';
import { genSalt, hash } from 'bcrypt';

const prisma = new PrismaClient();

const ADMIN_NOME = process.env.ADMIN_NOME ?? 'Administrador';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@integrare.com';
const ADMIN_SENHA = process.env.ADMIN_SENHA ?? 'admin123';

async function run() {
  const existente = await prisma.usuario.findUnique({
    where: { email: ADMIN_EMAIL },
  });
  if (existente) {
    console.log(
      `[seed:admin] Já existe um usuário com e-mail ${ADMIN_EMAIL}. Nada a fazer.`,
    );
    return;
  }

  const salt = await genSalt();
  const senhaHash = await hash(ADMIN_SENHA, salt);

  await prisma.usuario.create({
    data: {
      nome: ADMIN_NOME,
      email: ADMIN_EMAIL,
      senhaHash,
      salt,
      funcoes: [Funcao.ADMIN],
      ativo: true,
      criadoEm: new Date(),
    },
  });

  console.log(`[seed:admin] Usuário ADMIN criado: ${ADMIN_EMAIL}`);
}

try {
  await run();
} catch (error) {
  console.error('[seed:admin] Erro ao executar o seed:', error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
