export type Funcao = 'ADMIN' | 'ATENDENTE' | 'MEDICO';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  fotoUrl?: string | null;
  funcoes: Funcao[];
  ativo: boolean;
  criadoEm: string;
}

export interface DadosUsuario {
  nome: string;
  email: string;
  senha?: string;
  funcoes: Funcao[];
}

export type CreateUser = Omit<DadosUsuario, 'senha'> & { senha: string };

export interface LoginResponse {
  token: string;
  user: Usuario;
}

export interface ContratoProfissional {
  procedimentoId: string;
  porcentagemPadrao: number;
  porcentagemComInsumoClinica: number;
}

export interface DadosBancarios {
  banco?: string;
  agencia?: string;
  conta?: string;
  pix?: string;
}

export interface Profissional {
  id: string;
  nome: string;
  fotoUrl?: string | null;
  email?: string;
  cro: string;
  especialidade: string[];
  ativo: boolean;
  dadosBancarios?: DadosBancarios | null;
  contratos?: ContratoProfissional[];
}

export interface DadosDentista {
  nome: string;
  email: string;
  cro: string;
  especialidade: string[];
  dadosBancarios?: DadosBancarios;
  contratos: ContratoProfissional[];
}

export interface Procedimento {
  id: string;
  nome: string;
  descricao: string;
  valorBase: number;
  ativo: boolean;
}

export interface DadosProcedimento {
  nome: string;
  descricao: string;
  valorBase: number;
}

export interface Paciente {
  id: string;
  nome: string;
  cpf: string;
  fotoUrl?: string | null;
}

export interface DadosPaciente {
  nome: string;
  cpf: string;
}

export interface DadosPaciente {
  nome: string;
  cpf: string;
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
  dataAtendimento: string; // DD/MM/AAAA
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
  pacienteId: string;
  pacienteNome: string;
  pacienteCpf: string; // mascarado pelo backend: ***.222.333-**
  pacienteTipo: TipoPaciente;
  formaPagamento: FormaPagamento;
  valorBruto: number;
  taxaDesconto: number;
  valorLiquido: number;
  valorPago: number;
  statusPagamento: StatusPagamento;
  clienteQuitou: boolean;
  insumosClinica: boolean;
  percentualAplicado: number;
  valorProfissional: number;
  valorClinica: number;
  statusRepasse: StatusRepasse;
  dataRepasse: string | null;
  repasses?: RepasseAtendimento[];
}

export type StatusRepasse = 'PENDENTE' | 'PAGO' | 'ESTORNADO';
export type StatusPagamento = 'PENDENTE' | 'PARCIAL' | 'PAGO';

export interface RepasseAtendimento {
  id: string;
  valorBaseRecebido: number;
  percentualAplicado: number;
  valorProfissional: number;
  valorClinica: number;
  status: StatusRepasse;
  dataGeracao: string;
  dataPagamento: string | null;
}
