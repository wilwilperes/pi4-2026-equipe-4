import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { ensureUploadsDirs } from '../utils/upload.utils.js';
import {
  SENHA_TESTE,
  objectIdFromCode,
  parseFuncoes,
  resolvePasswordHash,
} from './seed-helpers.ts';

export const usersData = [
  {
    _id: 'U01',
    nome: 'Administrador Geral',
    email: 'admin@integrare.com.br',
    senha_hash: '$2b$10$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36eDQGzp4v29E7y5.18hQ.G',
    salt: '$2b$10$EixZaYVK1fsbw1ZfbX3OXe',
    funcoes: '["ADMIN"]',
    ativo: true,
    criado_em: '2026-09-01T08:00:00Z',
  },
  {
    _id: 'U02',
    nome: 'Atendente Padrão',
    email: 'atendente@integrare.com.br',
    senha_hash: '$2b$10$N9qo8uLOickgx2ZgcY4PZeQbXyo07q47fERH0q5w30F8z6.29iR.H',
    salt: '$2b$10$N9qo8uLOickgx2ZgcY4PZe',
    funcoes: '["ATENDENTE"]',
    ativo: true,
    criado_em: '2026-09-01T08:30:00Z',
  },
  {
    _id: 'U03',
    nome: 'Lucas Recepção',
    email: 'lucas@integrare.com.br',
    senha_hash: '$2b$10$O0rp9vMPjdlhy3ahdZ5QafRcYzp18r58gFSI1r6x41G9a7.30jS.I',
    salt: '$2b$10$O0rp9vMPjdlhy3ahdZ5Qaf',
    funcoes: '["ATENDENTE"]',
    ativo: true,
    criado_em: '2026-09-02T08:00:00Z',
  },
  {
    _id: 'U04',
    nome: 'Fernanda Recepção',
    email: 'fernanda@integrare.com.br',
    senha_hash: '$2b$10$P1sq0wNQkemiz4biea6RbgSdZaq29s69hGTJ2s7y52H0b8.41kT.J',
    salt: '$2b$10$P1sq0wNQkemiz4biea6Rbg',
    funcoes: '["ATENDENTE"]',
    ativo: true,
    criado_em: '2026-09-02T08:15:00Z',
  },
  {
    _id: 'U05',
    nome: 'Inativo Recepção',
    email: 'inativo.atendente@gmail.com',
    senha_hash: '$2b$10$Q2tr1xORlfnja5cjfb7SchTeAbr30t70iHUK3t8z63I1c9.52lU.K',
    salt: '$2b$10$Q2tr1xORlfnja5cjfb7Sch',
    funcoes: '["ATENDENTE"]',
    ativo: false,
    criado_em: '2026-09-03T09:00:00Z',
  },
  {
    _id: 'U06',
    nome: 'Carla Recepção',
    email: 'carla@integrare.com.br',
    senha_hash: '$2b$10$R3us2yPSmgokb6dkgc8TdiUfBcs41u81jIVL4u9a74J2d0.63mV.L',
    salt: '$2b$10$R3us2yPSmgokb6dkgc8Tdi',
    funcoes: '["ATENDENTE"]',
    ativo: true,
    criado_em: '2026-09-03T09:30:00Z',
  },
  {
    _id: 'U07',
    nome: 'Segundo Administrador',
    email: 'admin2@integrare.com.br',
    senha_hash: '$2b$10$S4vt3zQTnhplc7elhd9UejVgCdt52v92kJWM5v0b85K3e1.74nW.M',
    salt: '$2b$10$S4vt3zQTnhplc7elhd9Uej',
    funcoes: '["ADMIN"]',
    ativo: true,
    criado_em: '2026-09-04T10:00:00Z',
  },
  {
    _id: 'U08',
    nome: 'Inativo Administrador',
    email: 'inativo.admin@integrare.com',
    senha_hash: '$2b$10$T5wu4aRUoiqmd8fmie0VfkWhDeu63w03lKXN6w1c96L4f2.85oX.N',
    salt: '$2b$10$T5wu4aRUoiqmd8fmie0Vfk',
    funcoes: '["ADMIN"]',
    ativo: false,
    criado_em: '2026-09-05T11:00:00Z',
  },
  {
    _id: 'U09',
    nome: 'Patricia Recepção',
    email: 'patricia@integrare.com',
    senha_hash: '$2b$10$U6xv5bSVpjrne9gnjf1WglXiEfv74x14mLYO7x2d07M5g3.96pY.O',
    salt: '$2b$10$U6xv5bSVpjrne9gnjf1Wgl',
    funcoes: '["ATENDENTE"]',
    ativo: true,
    criado_em: '2026-09-05T11:30:00Z',
  },
  {
    _id: 'U10',
    nome: 'Everton Recepção',
    email: 'everton@integrare.com',
    senha_hash: '$2b$10$V7yw6cTWqksfo0hokg2XhmYjFgw85y25nMZP8y3e18N6h4.07qZ.P',
    salt: '$2b$10$V7yw6cTWqksfo0hokg2Xhm',
    funcoes: '["ATENDENTE"]',
    ativo: true,
    criado_em: '2026-09-06T14:00:00Z',
  },
];

export async function seedUsers(prisma: PrismaClient): Promise<void> {
  ensureUploadsDirs();
  for (const row of usersData) {
    const id = objectIdFromCode('usuario', row._id);
    const senhaHash = await resolvePasswordHash(row);

    const scalarData = {
      nome: row.nome,
      email: row.email,
      senhaHash,
      salt: row.salt,
      funcoes: parseFuncoes(row.funcoes),
      fotoUrl: '/uploads/defaults/logo-integrare.png',
      ativo: row.ativo,
      anonimizado: false,
      criadoEm: new Date(row.criado_em),
    };

    const _up = await prisma.usuario.upsert({
      where: { id },
      update: scalarData,
      create: { id, ...scalarData },
    });
    const acesso = row.ativo ? '' : ', acesso:"INATIVO - não loga"';
    console.log(`[seed:users] {cod:"${row._id}", id:"${id}", nome:"${row.nome}", email:"${row.email}", senha:"${SENHA_TESTE}", ativo:${row.ativo}${acesso}, funcoes:${row.funcoes}}`);
  }
  console.log(`[seed:users] ${usersData.length} usuários processados.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await seedUsers(prisma);
  } catch (error) {
    console.error('[seed:users] Erro ao executar o seed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
