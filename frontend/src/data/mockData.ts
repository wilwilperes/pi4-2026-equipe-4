import type { Funcao, Procedimento, StatusPagamento, StatusRepasse } from '../types';

interface RegraRepasse {
  id: string;
  medicoId: string;
  procedimentoId: string;
  percentualPadrao: number;
  percentualInsumo: number;
}

interface Servico {
  id: string;
  medicoId: string;
  medicoNome: string;
  procedimentoId: string;
  procedimentoNome: string;
  data: string;
  pacienteNome: string;
  pacienteTipo: string;
  formaPagamento: string;
  valorBruto: number;
  taxaDesconto: number;
  insumoClinica: boolean;
  percentualAplicado: number;
  valorLiquido: number;
  valorMedico: number;
  valorClinica: number;
  statusRepasse: StatusRepasse;
  registradoEm: string;
  statusPagamento: StatusPagamento;
  valorPago: number;
}

// Credenciais de teste para a tela de login (mock, sem backend real ainda).
interface MockUsuario {
  id: string;
  nome: string;
  email: string;
  senha: string;
  funcao: Funcao;
  ativo: boolean;
  crm?: string;
  especialidade?: string;
}

export const MOCK_USUARIOS: MockUsuario[] = [
  {
    id: 'u-admin',
    nome: 'Administradora',
    email: 'admin@integrare.com',
    senha: 'integrare123',
    funcao: 'ADMIN',
    ativo: true,
  },
  {
    id: 'u-atendente',
    nome: 'Camila Souza',
    email: 'atendente@integrare.com',
    senha: 'integrare123',
    funcao: 'ATENDENTE',
    ativo: true,
  },
  {
    id: 'u-medico-1',
    nome: 'Dr. Ricardo Alves',
    email: 'ricardo@integrare.com',
    senha: 'integrare123',
    funcao: 'MEDICO',
    ativo: true,
    crm: 'CRM-CE 12345',
    especialidade: 'Ortopedia',
  },
  {
    id: 'u-medico-2',
    nome: 'Dra. Fernanda Lima',
    email: 'fernanda@integrare.com',
    senha: 'integrare123',
    funcao: 'MEDICO',
    ativo: true,
    crm: 'CRM-CE 54321',
    especialidade: 'Dermatologia',
  },
];

export const MOCK_PROCEDIMENTOS: Procedimento[] = [
  { id: 'p-1', nome: 'Consulta ortopédica', descricao: 'Avaliação clínica geral', valorBase: 250, ativo: true },
  { id: 'p-2', nome: 'Infiltração articular', descricao: 'Procedimento ambulatorial', valorBase: 480, ativo: true },
  { id: 'p-3', nome: 'Limpeza de pele', descricao: 'Procedimento dermatológico', valorBase: 220, ativo: true },
  { id: 'p-4', nome: 'Peeling químico', descricao: 'Procedimento estético', valorBase: 350, ativo: true },
];

export const MOCK_REGRAS_REPASSE: RegraRepasse[] = [
  { id: 'u-medico-1__p-1', medicoId: 'u-medico-1', procedimentoId: 'p-1', percentualPadrao: 60, percentualInsumo: 50 },
  { id: 'u-medico-1__p-2', medicoId: 'u-medico-1', procedimentoId: 'p-2', percentualPadrao: 55, percentualInsumo: 40 },
  { id: 'u-medico-2__p-3', medicoId: 'u-medico-2', procedimentoId: 'p-3', percentualPadrao: 65, percentualInsumo: 55 },
  { id: 'u-medico-2__p-4', medicoId: 'u-medico-2', procedimentoId: 'p-4', percentualPadrao: 60, percentualInsumo: 45 },
];

export const MOCK_SERVICOS: Servico[] = [
  {
    id: 's-1',
    medicoId: 'u-medico-1',
    medicoNome: 'Dr. Ricardo Alves',
    procedimentoId: 'p-1',
    procedimentoNome: 'Consulta ortopédica',
    data: '2026-09-02',
    pacienteNome: 'João Pereira',
    pacienteTipo: 'Particular',
    formaPagamento: 'PIX',
    valorBruto: 250,
    taxaDesconto: 0,
    insumoClinica: false,
    percentualAplicado: 60,
    valorLiquido: 250,
    valorMedico: 150,
    valorClinica: 100,
    statusRepasse: 'PAGO',
    registradoEm: '2026-09-02T14:00:00.000Z',
    statusPagamento: 'PAGO',
    valorPago: 250,
  },
  {
    id: 's-2',
    medicoId: 'u-medico-1',
    medicoNome: 'Dr. Ricardo Alves',
    procedimentoId: 'p-2',
    procedimentoNome: 'Infiltração articular',
    data: '2026-09-08',
    pacienteNome: 'Maria Costa',
    pacienteTipo: 'Convênio',
    formaPagamento: 'Convênio',
    valorBruto: 480,
    taxaDesconto: 5,
    insumoClinica: true,
    percentualAplicado: 40,
    valorLiquido: 456,
    valorMedico: 182.4,
    valorClinica: 273.6,
    statusRepasse: 'PENDENTE',
    registradoEm: '2026-09-08T09:30:00.000Z',
    statusPagamento: 'PENDENTE',
    valorPago: 0,
  },
  {
    id: 's-3',
    medicoId: 'u-medico-2',
    medicoNome: 'Dra. Fernanda Lima',
    procedimentoId: 'p-3',
    procedimentoNome: 'Limpeza de pele',
    data: '2026-09-12',
    pacienteNome: 'Ana Rodrigues',
    pacienteTipo: 'Particular',
    formaPagamento: 'Cartão de débito',
    valorBruto: 220,
    taxaDesconto: 0,
    insumoClinica: false,
    percentualAplicado: 65,
    valorLiquido: 220,
    valorMedico: 143,
    valorClinica: 77,
    statusRepasse: 'PENDENTE',
    registradoEm: '2026-09-12T11:15:00.000Z',
    statusPagamento: 'PENDENTE',
    valorPago: 0,
  },
  {
    id: 's-4',
    medicoId: 'u-medico-2',
    medicoNome: 'Dra. Fernanda Lima',
    procedimentoId: 'p-4',
    procedimentoNome: 'Peeling químico',
    data: '2026-09-15',
    pacienteNome: 'Beatriz Nunes',
    pacienteTipo: 'Particular',
    formaPagamento: 'Dinheiro',
    valorBruto: 350,
    taxaDesconto: 0,
    insumoClinica: true,
    percentualAplicado: 45,
    valorLiquido: 350,
    valorMedico: 157.5,
    valorClinica: 192.5,
    statusRepasse: 'PAGO',
    registradoEm: '2026-09-15T16:45:00.000Z',
    statusPagamento: 'PENDENTE',
    valorPago: 0,
  },
];
