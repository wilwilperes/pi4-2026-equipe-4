import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { ensureUploadsDirs } from '../utils/upload.utils.js';
import { objectIdFromCode } from './seed-helpers.ts';

export const patientsData = [
  {
    _id: 'PAC01',
    nome: 'Carlos Eduardo',
    cpf: '111.222.333-44',
    criado_em: '2026-09-10T08:00:00Z',
  },
  {
    _id: 'PAC02',
    nome: 'Mariana Souza Vasconcelos',
    cpf: '222.333.444-55',
    criado_em: '2026-09-10T09:00:00Z',
  },
  {
    _id: 'PAC03',
    nome: 'Mariana Souza Vasconcelos',
    cpf: '333.444.555-66',
    criado_em: '2026-09-11T10:00:00Z',
  },
  {
    _id: 'PAC04',
    nome: 'João Pedro Martins',
    cpf: '444.555.666-77',
    criado_em: '2026-09-11T11:00:00Z',
  },
  {
    _id: 'PAC05',
    nome: 'Beatriz Lima Cavalcante',
    cpf: '555.666.777-88',
    criado_em: '2026-09-12T14:00:00Z',
  },
  {
    _id: 'PAC06',
    nome: 'Marcos Vinicius Freitas',
    cpf: '666.777.888-99',
    criado_em: '2026-09-12T15:00:00Z',
  },
  {
    _id: 'PAC07',
    nome: 'Amanda Costa Ribeiro',
    cpf: '777.888.999-00',
    criado_em: '2026-09-13T09:00:00Z',
  },
  {
    _id: 'PAC08',
    nome: 'Felipe Silva Santos',
    cpf: '888.999.000-11',
    criado_em: '2026-09-13T10:00:00Z',
  },
  {
    _id: 'PAC09',
    nome: 'Larissa Gomes Nogueira',
    cpf: '999.000.111-22',
    criado_em: '2026-09-14T11:00:00Z',
  },
  {
    _id: 'PAC10',
    nome: 'Gabriela Rocha Mendes',
    cpf: '000.111.222-33',
    criado_em: '2026-09-14T14:00:00Z',
  },
];

export async function seedPatients(prisma: PrismaClient): Promise<void> {
  ensureUploadsDirs();
  const defaultPhotos = [
    '/uploads/defaults/destista_homem_01.jpg',
    '/uploads/defaults/dentista_mulher_01.jpg',
    '/uploads/defaults/dentista_mulher_02.png',
  ];

  for (let index = 0; index < patientsData.length; index++) {
    const row = patientsData[index];
    const id = objectIdFromCode('paciente', row._id);
    const fotoUrl = defaultPhotos[index % defaultPhotos.length];

    const scalarData = {
      nome: row.nome,
      cpf: row.cpf,
      fotoUrl,
      anonimizado: false,
      criadoEm: new Date(row.criado_em),
    };

    const _up = await prisma.paciente.upsert({
      where: { id },
      update: scalarData,
      create: { id, ...scalarData },
    });
    console.log(`[seed:patients] {cod:"${row._id}", id:"${id}", nome:"${row.nome}", cpf:"${row.cpf}", criadoEm:"${row.criado_em}"}`);
  }
  console.log(`[seed:patients] ${patientsData.length} pacientes processados.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await seedPatients(prisma);
  } catch (error) {
    console.error('[seed:patients] Erro ao executar o seed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
