import 'dotenv/config';
import { PrismaClient, Funcao } from '@prisma/client';
import { genSalt, hash } from 'bcrypt';
import { createInterface } from 'readline';

const VALID_ROLES: Funcao[] = [Funcao.ADMIN, Funcao.ATENDENTE];
const DEFAULT_PASSWORD = 'senha123';

function ask(rl: ReturnType<typeof createInterface>, question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, (answer) => resolve(answer.trim())));
}

async function main(): Promise<void> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  try {
    const args = process.argv.slice(2);
    let email = args[0] ?? '';
    let roleInput = args[1] ?? '';

    if (!email) {
      email = await ask(rl, 'Email: ');
    }

    if (!email || !email.includes('@')) {
      console.error('Erro: email inválido.');
      process.exitCode = 1;
      return;
    }

    if (!roleInput) {
      console.log(`Funções disponíveis: ${VALID_ROLES.join(', ')}`);
      roleInput = await ask(rl, 'Função (ADMIN ou ATENDENTE): ');
    }

    const role = roleInput.trim().toUpperCase() as Funcao;

    if (!VALID_ROLES.includes(role)) {
      console.error(`Erro: função inválida "${roleInput}". Use: ${VALID_ROLES.join(', ')}`);
      process.exitCode = 1;
      return;
    }

    const prisma = new PrismaClient();

    try {
      const existing = await prisma.usuario.findUnique({ where: { email } });

      if (existing) {
        console.log(`\nUsuário já existe:`);
        console.log(`  ID:     ${existing.id}`);
        console.log(`  Email:  ${existing.email}`);
        console.log(`  Nome:   ${existing.nome}`);
        console.log(`  Função: ${existing.funcoes.join(', ')}`);
        console.log(`  Ativo:  ${existing.ativo}`);
        return;
      }

      const nome = email.split('@')[0];
      const salt = await genSalt();
      const senhaHash = await hash(DEFAULT_PASSWORD, salt);

      const user = await prisma.usuario.create({
        data: {
          nome,
          email,
          senhaHash,
          salt,
          funcoes: [role],
          fotoUrl: '/uploads/defaults/logo-integrare.png',
          ativo: true,
          criadoEm: new Date(),
        },
      });

      console.log(`\nUsuário criado com sucesso:`);
      console.log(`  ID:     ${user.id}`);
      console.log(`  Email:  ${user.email}`);
      console.log(`  Nome:   ${user.nome}`);
      console.log(`  Função: ${user.funcoes.join(', ')}`);
      console.log(`  Senha:  ${DEFAULT_PASSWORD}`);
    } finally {
      await prisma.$disconnect();
    }
  } finally {
    rl.close();
  }
}

await main().catch((err) => {
  console.error('Erro inesperado:', err);
  process.exitCode = 1;
});
