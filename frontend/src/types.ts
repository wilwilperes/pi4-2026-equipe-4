// ---------- Tipos da API (espelham os DTOs do backend) ----------

export type Funcao = 'ADMIN' | 'ATENDENTE';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  funcoes: Funcao[];
  ativo: boolean;
  criadoEm: string;
}

export interface LoginResponse {
  token: string;
  user: Usuario;
}

export interface Profissional {
  id: string;
  nome: string;
  cro: string;
  especialidade: string;
  ativo: boolean;
}

export interface Procedimento {
  id: string;
  nome: string;
  descricao: string;
  valorBase: number;
  ativo: boolean;
}

export type TipoPaciente = 'PARTICULAR' | 'CONVENIO';

export type FormaPagamento =
  | 'PIX'
  | 'DINHEIRO'
  | 'CARTAO_DEBITO'
  | 'CARTAO_CREDITO'
  | 'CONVENIO'
  | 'BOLETO';

export interface CreateAtendimento {
  profissionalId: string;
  procedimentoId: string;
  dataAtendimento: string; // DD/MM/AAAA
  pacienteNome: string;
  pacienteTipo: TipoPaciente;
  formaPagamento: FormaPagamento;
  valorBruto: number;
  taxaDesconto: number;
  insumosClinica: boolean;
}

export interface Atendimento {
  id: string;
  dataAtendimento: string; // DD/MM/AAAA
  professional: { id: string; nome: string };
  procedure: { id: string; nome: string };
  pacienteNome: string;
  pacienteTipo: TipoPaciente;
  formaPagamento: FormaPagamento;
  valorBruto: number;
  taxaDesconto: number;
  valorLiquido: number;
  insumosClinica: boolean;
  percentualAplicado: number;
  valorProfissional: number;
  valorClinica: number;
  statusRepasse: StatusRepasse;
  dataRepasse: string | null;
}

// ---------- Tipos dos dados mockados (telas ainda sem rota no backend) ----------

export type StatusRepasse = 'PENDENTE' | 'PAGO' | 'ESTORNADO';

export type StatusPagamento = 'PENDENTE' | 'PARCIAL' | 'PAGO';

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
  statusPagamento: StatusPagamento; // pagamento do paciente à clínica
  valorPago: number;
  statusRepasse: StatusRepasse;
  registradoEm: string; // ISO datetime
}
