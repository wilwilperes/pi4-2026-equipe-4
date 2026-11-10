import { PACIENTES_SEED } from '../data/pacientesSeed';
import type { DadosPaciente, Paciente } from '../types';
import { api, ApiError } from './api';
import type { ListaServicos } from './servicos';

const ROTAS = {
  listar: '/patients/getall-patients',
  buscar: (id: string) => `/patients/get-patient/${id}`,
  cadastrar: '/patients/create-patient',
  editar: (id: string) => `/patients/update-patient/${id}`,
  excluir: (id: string) => `/patients/delete-patient/${id}`,
  atendimentos: (id: string) => `/appointments/get-patient-appointments/${id}`,
};

export interface ListaPacientes {
  pacientes: Paciente[];
  local: boolean;
}

export async function listarPacientes(): Promise<ListaPacientes> {
  try {
    const pacientes = await api.get<Paciente[]>(ROTAS.listar);
    return { pacientes, local: false };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return { pacientes: PACIENTES_SEED, local: true };
    }
    throw e;
  }
}

export function buscarPaciente(id: string): Promise<Paciente> {
  return api.get<Paciente>(ROTAS.buscar(id));
}

export function cadastrarPaciente(dados: DadosPaciente): Promise<Paciente> {
  return api.post<Paciente>(ROTAS.cadastrar, dados);
}

export function editarPaciente(id: string, dados: DadosPaciente): Promise<Paciente> {
  return api.patch<Paciente>(ROTAS.editar(id), dados);
}

export function excluirPaciente(id: string): Promise<null> {
  return api.delete<null>(ROTAS.excluir(id));
}

export function listarAtendimentosPaciente(id: string): Promise<ListaServicos> {
  return api.get<ListaServicos>(ROTAS.atendimentos(id));
}

export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

export function formatarCpf(cpf: string): string {
  const d = somenteDigitos(cpf).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

export function mascararCpf(cpf: string): string {
  const digitos = somenteDigitos(cpf);
  if (digitos.length !== 11) return cpf;
  return `***.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-**`;
}
