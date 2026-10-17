import type { StatusRepasse } from '@prisma/client';

/** Dados fixos (mock) enquanto as rotas financeiras não usam o banco. */
export interface FixtureService {
  id: string;
  dataAtendimento: Date;
  professional: { id: string; nome: string };
  procedure: { id: string; nome: string };
  pacienteNome: string;
  valorLiquido: number;
  percentualAplicado: number;
  valorProfissional: number;
  valorClinica: number;
  statusRepasse: StatusRepasse;
  dataRepasse: Date | null;
}

const JOAO = { id: '507f1f77bcf86cd799439012', nome: 'Dr. João Souza' };
const ANA = { id: '507f1f77bcf86cd799439022', nome: 'Dra. Ana Lima' };
const ECG = { id: '507f1f77bcf86cd799439013', nome: 'Eletrocardiograma' };
const LIMPEZA = { id: '507f1f77bcf86cd799439023', nome: 'Limpeza' };

const dia = (ano: number, mes: number, d: number): Date =>
  new Date(Date.UTC(ano, mes - 1, d));

export const FIXTURE_PROFESSIONALS = [JOAO, ANA];

export const buildFixtureServices = (): FixtureService[] => [
  {
    id: '507f1f77bcf86cd799439031',
    dataAtendimento: dia(2026, 11, 10),
    professional: JOAO,
    procedure: ECG,
    pacienteNome: 'Carlos Pereira',
    valorLiquido: 180,
    percentualAplicado: 50,
    valorProfissional: 90,
    valorClinica: 90,
    statusRepasse: 'PENDENTE',
    dataRepasse: null,
  },
  {
    id: '507f1f77bcf86cd799439032',
    dataAtendimento: dia(2026, 11, 12),
    professional: ANA,
    procedure: LIMPEZA,
    pacienteNome: 'Maria Oliveira',
    valorLiquido: 120,
    percentualAplicado: 60,
    valorProfissional: 72,
    valorClinica: 48,
    statusRepasse: 'PAGO',
    dataRepasse: dia(2026, 11, 14),
  },
  {
    id: '507f1f77bcf86cd799439033',
    dataAtendimento: dia(2026, 11, 18),
    professional: JOAO,
    procedure: LIMPEZA,
    pacienteNome: 'Pedro Santos',
    valorLiquido: 100,
    percentualAplicado: 60,
    valorProfissional: 60,
    valorClinica: 40,
    statusRepasse: 'PENDENTE',
    dataRepasse: null,
  },
  {
    id: '507f1f77bcf86cd799439034',
    dataAtendimento: dia(2026, 12, 2),
    professional: ANA,
    procedure: ECG,
    pacienteNome: 'Lucas Almeida',
    valorLiquido: 135,
    percentualAplicado: 50,
    valorProfissional: 67.5,
    valorClinica: 67.5,
    statusRepasse: 'PAGO',
    dataRepasse: dia(2026, 12, 5),
  },
];
