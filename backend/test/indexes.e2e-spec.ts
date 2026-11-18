import 'dotenv/config';
import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * Verifica se os índices dos filtros (docs/indices-filtros.pdf) existem de fato
 * no MongoDB depois do `prisma db push`.
 * Execução: npx vitest run --config ./vitest.config.e2e.ts test/indexes
 */
const testUrl = (): string => {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error('DATABASE_URL não definida.');
  return base.replace(/\/([^/?]+)(\?|$)/, '/$1_test$2');
};

const prisma = new PrismaClient({ datasourceUrl: testUrl() });

const ESPERADOS: Record<string, string[][]> = {
  servicos_realizados: [
    ['data_atendimento', 'profissional_id'],
    ['profissional_id', 'data_atendimento'],
    ['status_repasse', 'data_atendimento'],
    ['procedimento_id'],
    ['paciente_id'],
    ['atendente_id'],
  ],
  solicitacoes_lgpd: [
    ['status', 'criado_em'],
    ['usuario_id'],
    ['profissional_id'],
    ['paciente_id'],
  ],
  logs_auditoria: [['usuario_id', 'criado_em']],
  usuarios: [['email']],
  profissionais: [['email']],
};

const listarIndices = async (colecao: string): Promise<string[][]> => {
  const res = (await prisma.$runCommandRaw({ listIndexes: colecao })) as any;
  return res.cursor.firstBatch.map((i: any) => Object.keys(i.key));
};

describe('Índices das colunas usadas em filtros', () => {
  beforeAll(() => {
    execSync('npx prisma db push --skip-generate', {
      env: { ...process.env, DATABASE_URL: testUrl() },
      stdio: 'ignore',
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  for (const [colecao, indices] of Object.entries(ESPERADOS)) {
    for (const campos of indices) {
      it(`${colecao}: índice em (${campos.join(', ')})`, async () => {
        const existentes = await listarIndices(colecao);
        expect(existentes).toContainEqual(campos);
      });
    }
  }
});
