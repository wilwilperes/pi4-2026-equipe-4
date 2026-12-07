import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { ensureUploadsDirs } from '../utils/upload.utils.js';
import { cleanCode, objectIdFromCode, required } from './seed-helpers.ts';
import { proceduresData } from './procedures.seed.ts';

export const professionalsData = [
  {
    _id: 'PROF01',
    nome: 'Dra. Juliana',
    email: 'juliana@clinica.com',
    cro: 'CRO-CE 10201',
    especialidade: ['Ortodontia'],
    ativo: true,
    criado_em: '2026-09-01T09:00:00Z',
  },
  {
    _id: 'PROF02',
    nome: 'Dr. Marcelo Fontes',
    email: 'marcelo@clinica.com',
    cro: 'CRO-CE 10202',
    especialidade: ['Endodontia'],
    ativo: true,
    criado_em: '2026-09-01T09:15:00Z',
  },
  {
    _id: 'PROF03',
    nome: 'Dra. Camila Nogueira',
    email: 'camila@clinica.com',
    cro: 'CRO-CE 10203',
    especialidade: ['Periodontia'],
    ativo: true,
    criado_em: '2026-09-01T09:30:00Z',
  },
  {
    _id: 'PROF04',
    nome: 'Dr. Tiago Meireles',
    email: 'tiago@clinica.com',
    cro: 'CRO-CE 10204',
    especialidade: ['Implantodontia'],
    ativo: true,
    criado_em: '2026-09-02T10:00:00Z',
  },
  {
    _id: 'PROF05',
    nome: 'Dra. Renata Alencar',
    email: 'renata@clinica.com',
    cro: 'CRO-CE 10205',
    especialidade: ['Clínica Geral'],
    ativo: true,
    criado_em: '2026-09-02T10:30:00Z',
  },
  {
    _id: 'PROF06',
    nome: 'Dr. André Vasconcelos',
    email: 'andre@clinica.com',
    cro: 'CRO-CE 10206',
    especialidade: ['Cirurgia Bucomaxilo'],
    ativo: true,
    criado_em: '2026-09-03T11:00:00Z',
  },
  {
    _id: 'PROF07',
    nome: 'Dra. Bianca Ribeiro',
    email: 'bianca@clinica.com',
    cro: 'CRO-CE 10207',
    especialidade: ['Odontopediatria'],
    ativo: true,
    criado_em: '2026-09-03T11:30:00Z',
  },
  {
    _id: 'PROF08',
    nome: 'Dr. Paulo Henrique',
    email: 'paulo@clinica.com',
    cro: 'CRO-CE 10208',
    especialidade: ['Prótese Dentária'],
    ativo: true,
    criado_em: '2026-09-04T14:00:00Z',
  },
  {
    _id: 'PROF09',
    nome: 'Dra. Sofia Martins',
    email: 'sofia@clinica.com',
    cro: 'CRO-CE 10209',
    especialidade: ['Harmonização Orofacial'],
    ativo: true,
    criado_em: '2026-09-04T14:30:00Z',
  },
  {
    _id: 'PROF10',
    nome: 'Dr. Fernando Inativo',
    email: 'fernando@clinica.com',
    cro: 'CRO-CE 10210',
    especialidade: ['Clínica Geral'],
    ativo: false,
    criado_em: '2026-09-05T15:00:00Z',
  },
];

export const bankDetailsData = [
  {
    profissional_id: 'PROF01',
    banco: 'Banco do Brasil',
    agencia: '1234-5',
    conta: '56789-0',
    pix: 'juliana@clinica.com',
  },
  {
    profissional_id: 'PROF02',
    banco: 'Bradesco',
    agencia: '2345-6',
    conta: '67890-1',
    pix: '12345678901',
  },
  {
    profissional_id: 'PROF03',
    banco: 'Itaú',
    agencia: '3456-7',
    conta: '78901-2',
    pix: '(88) 99101-0003',
  },
  {
    profissional_id: 'PROF04',
    banco: 'Caixa Econômica',
    agencia: '4567-8',
    conta: '89012-3',
    pix: 'tiago@clinica.com',
  },
  {
    profissional_id: 'PROF05',
    banco: 'Santander',
    agencia: '5678-9',
    conta: '90123-4',
    pix: '56789012345',
  },
  {
    profissional_id: 'PROF06',
    banco: 'Banco Inter',
    agencia: '0001',
    conta: '123456-7',
    pix: 'andre@clinica.com',
  },
  {
    profissional_id: 'PROF07',
    banco: 'Nubank',
    agencia: '0001',
    conta: '234567-8',
    pix: '(88) 99101-0007',
  },
  {
    profissional_id: 'PROF08',
    banco: 'Sicredi',
    agencia: '6789-0',
    conta: '345678-9',
    pix: 'paulo@clinica.com',
  },
  {
    profissional_id: 'PROF09',
    banco: 'C6 Bank',
    agencia: '0001',
    conta: '456789-0',
    pix: 'sofia@clinica.com',
  },
  {
    profissional_id: 'PROF10',
    banco: 'Banco do Nordeste',
    agencia: '7890-1',
    conta: '567890-1',
    pix: 'fernando.inativo@clinica.com',
  },
];

export const contractsData = [
  {
    profissional_id: 'PROF01',
    procedimento_id: 'PROC07',
    porcentagem_padrao: 50,
    porcentagem_com_insumo_clinica: 40,
  },
  {
    profissional_id: 'PROF01',
    procedimento_id: 'PROC01',
    porcentagem_padrao: -15,
    porcentagem_com_insumo_clinica: 0,
  },
  {
    profissional_id: 'PROF02',
    procedimento_id: 'PROC04',
    porcentagem_padrao: 45,
    porcentagem_com_insumo_clinica: 35,
  },
  {
    profissional_id: 'PROF03',
    procedimento_id: 'PROC08',
    porcentagem_padrao: 40,
    porcentagem_com_insumo_clinica: 30,
  },
  {
    profissional_id: 'PROF04',
    procedimento_id: 'PROC06',
    porcentagem_padrao: 35,
    porcentagem_com_insumo_clinica: 25,
  },
  {
    profissional_id: 'PROF05',
    procedimento_id: 'PROC01',
    porcentagem_padrao: 40,
    porcentagem_com_insumo_clinica: 30,
  },
  {
    profissional_id: 'PROF05',
    procedimento_id: 'PROC02',
    porcentagem_padrao: 40,
    porcentagem_com_insumo_clinica: 30,
  },
  {
    profissional_id: 'PROF06',
    procedimento_id: 'PROC03',
    porcentagem_padrao: 50,
    porcentagem_com_insumo_clinica: 40,
  },
  {
    profissional_id: 'PROF08',
    procedimento_id: 'PROC09',
    porcentagem_padrao: 40,
    porcentagem_com_insumo_clinica: 30,
  },
  {
    profissional_id: 'PROF09',
    procedimento_id: 'PROC05',
    porcentagem_padrao: 45,
    porcentagem_com_insumo_clinica: 35,
  },
];

export async function seedProfessionals(prisma: PrismaClient): Promise<void> {
  ensureUploadsDirs();
  const defaultPhotos = [
    '/uploads/defaults/dentista_mulher_01.jpg',
    '/uploads/defaults/destista_homem_01.jpg',
    '/uploads/defaults/dentista_mulher_02.png',
  ];

  const procedimentos = new Map(
    proceduresData.map((row) => [
      cleanCode(row._id),
      objectIdFromCode('procedimento', row._id),
    ]),
  );

  for (let index = 0; index < professionalsData.length; index++) {
    const row = professionalsData[index];
    const code = cleanCode(row._id);
    const id = objectIdFromCode('profissional', code);
    const fotoUrl = defaultPhotos[index % defaultPhotos.length];

    const banco = bankDetailsData.find(
      (item) => cleanCode(item.profissional_id) === code,
    );

    const dadosBancarios = banco
      ? {
          banco: banco.banco,
          agencia: banco.agencia,
          conta: banco.conta,
          pix: String(banco.pix),
        }
      : null;

    const contratos = contractsData
      .filter((item) => cleanCode(item.profissional_id) === code)
      .map((item) => ({
        procedimentoId: required(
          procedimentos,
          item.procedimento_id,
          'Procedimento do contrato',
        ),
        porcentagemPadrao: item.porcentagem_padrao,
        porcentagemComInsumoClinica: item.porcentagem_com_insumo_clinica,
      }));

    const scalarData = {
      nome: row.nome,
      email: row.email,
      cro: row.cro,
      especialidade: Array.isArray(row.especialidade) ? row.especialidade : [row.especialidade],
      fotoUrl,
      ativo: row.ativo,
      anonimizado: false,
      criadoEm: new Date(row.criado_em),
    };

    const _up = await prisma.profissional.upsert({
      where: { id },
      update: {
        ...scalarData,
        dadosBancarios: dadosBancarios
          ? { set: dadosBancarios }
          : { unset: true },
        contratos: { set: contratos },
      },
      create: {
        id,
        ...scalarData,
        dadosBancarios,
        contratos,
      },
    });
    console.log(`[seed:professionals] upsert id=${id} cod=${row._id} nome=${row.nome} email=${row.email} cro=${row.cro} especialidade=${row.especialidade} ativo=${row.ativo} banco=${banco?banco.banco:''} contratos=${contratos.length}`);
  }
  console.log(`[seed:professionals] ${professionalsData.length} profissionais processados.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await seedProfessionals(prisma);
  } catch (error) {
    console.error('[seed:professionals] Erro ao executar o seed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
