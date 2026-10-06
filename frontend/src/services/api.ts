const API_URL = 'http://localhost:3000';

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Erro na requisição');
  }

  return data.data ?? data;
}

export interface LoginUser {
  id: string;
  nome: string;
  email: string;
  funcoes: ('ADMIN' | 'ATENDENTE' | 'MEDICO')[];
  ativo: boolean;
  criadoEm: string;
}

export interface LoginResponse {
  token: string;
  user: LoginUser;
}

export async function login(
  email: string,
  senha: string,
): Promise<LoginResponse> {
  return request<LoginResponse>('/login', {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  });
}

export interface Profissional {
  id: string;
  nome: string;
  cro: string;
  especialidade: string;
  ativo: boolean;
}

export async function buscarProfissionais(
  token: string,
): Promise<Profissional[]> {
  return request<Profissional[]>('/professionals/getall-professionals', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export interface RegistrarAgendamento {
  profissionalId: string;
  procedimentoId: string;
  dataAtendimento: string;
  pacienteNome: string;
  pacienteTipo: 'PARTICULAR' | 'CONVENIO';
  formaPagamento:
    | 'PIX'
    | 'DINHEIRO'
    | 'CARTAO_DEBITO'
    | 'CARTAO_CREDITO'
    | 'CONVENIO'
    | 'BOLETO';
  valorBruto: number;
  taxaDesconto: number;
  insumosClinica: boolean;
}

export async function registrarAgendamento(
  token: string,
  dados: RegistrarAgendamento,
) {
  return request('/appointments/register-appointment', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(dados),
  });
}
