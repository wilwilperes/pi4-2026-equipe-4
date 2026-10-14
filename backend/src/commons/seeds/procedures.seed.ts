import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { objectIdFromCode } from './seed-helpers.ts';

export const proceduresData = [
  {
    _id: 'PROC01',
    nome: 'Limpeza e Profilaxia',
    descricao: 'Remoção de tártaro e biofilme',
    valor_base: 150,
    ativo: true,
  },
  {
    _id: 'PROC02',
    nome: 'Restauração em Resina',
    descricao: 'Restauração estética direta em resina composta',
    valor_base: 180,
    ativo: true,
  },
  {
    _id: 'PROC03',
    nome: 'Extração Simples',
    descricao: 'Exodontia convencional de dente permanente',
    valor_base: 220,
    ativo: true,
  },
  {
    _id: 'PROC04',
    nome: 'Tratamento de Canal',
    descricao: 'Endodontia mecanizada em molar',
    valor_base: 850,
    ativo: true,
  },
  {
    _id: 'PROC05',
    nome: 'Clareamento Dental',
    descricao: 'Clareamento a laser em consultório',
    valor_base: 900,
    ativo: true,
  },
  {
    _id: 'PROC06',
    nome: 'Implante Dentário',
    descricao: 'Instalação de implante de titânio unitário',
    valor_base: 2200,
    ativo: true,
  },
  {
    _id: 'PROC07',
    nome: 'Manutenção Ortodôntica',
    descricao: 'Ativação periódica e troca de ligaduras',
    valor_base: 130,
    ativo: true,
  },
  {
    _id: 'PROC08',
    nome: 'Raspagem Periodontal',
    descricao: 'Raspagem supra e subgengival por sextante',
    valor_base: 300,
    ativo: true,
  },
  {
    _id: 'PROC09',
    nome: 'Prótese Total Removível',
    descricao: 'Confecção de prótese acrílica bimaxilar',
    valor_base: 1600,
    ativo: true,
  },
  {
    _id: 'PROC10',
    nome: 'Aplicação Tópica de Flúor',
    descricao: 'Procedimento preventivo descontinuado',
    valor_base: 80,
    ativo: false,
  },
];

export async function seedProcedures(prisma: PrismaClient): Promise<void> {
  for (const row of proceduresData) {
    const id = objectIdFromCode('procedimento', row._id);

    const scalarData = {
      nome: row.nome,
      descricao: row.descricao,
      valorBase: row.valor_base,
      ativo: row.ativo,
    };

    const _up = await prisma.procedimento.upsert({
      where: { id },
      update: scalarData,
      create: { id, ...scalarData },
    });
    console.log(`[seed:procedures] {cod:"${row._id}", id:"${id}", nome:"${row.nome}", valorBase:${row.valor_base}, ativo:${row.ativo}, descricao:"${row.descricao}"}`);
  }
  console.log(`[seed:procedures] ${proceduresData.length} procedimentos processados.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await seedProcedures(prisma);
  } catch (error) {
    console.error('[seed:procedures] Erro ao executar o seed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
