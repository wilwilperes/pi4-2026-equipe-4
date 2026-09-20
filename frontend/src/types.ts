export type Funcao = 'ADMIN' | 'ATENDENTE' | 'MEDICO';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  senha: string;
  funcao: Funcao;
  ativo: boolean;
  crm?: string;
  especialidade?: string;
}

export interface Procedimento {
  id: string;
  nome: string;
  descricao: string;
  valorBase: number;
  ativo: boolean;
}

export interface RegraRepasse {
  id: string;
  medicoId: string;
  procedimentoId: string;
  percentualPadrao: number;
  percentualInsumo: number;
}

export type StatusRepasse = 'PENDENTE' | 'PAGO';

export interface Servico {
  id: string;
  medicoId: string;
  medicoNome: string;
  procedimentoId: string;
  procedimentoNome: string;
  data: string; // ISO date (yyyy-mm-dd)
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
  registradoEm: string; // ISO datetime
}
