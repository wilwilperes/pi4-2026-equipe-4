import { PACIENTES_SEED } from '../data/pacientesSeed';
import type { Paciente } from '../types';
import { api, ApiError } from './api';

const ROTA_LISTAGEM = '/patients/getall-patients';

export interface ListaPacientes {
  pacientes: Paciente[];
  local: boolean;
}

export async function listarPacientes(): Promise<ListaPacientes> {
  try {
    const pacientes = await api.get<Paciente[]>(ROTA_LISTAGEM);
    return { pacientes, local: false };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return { pacientes: PACIENTES_SEED, local: true };
    }
    throw e;
  }
}

export function mascararCpf(cpf: string): string {
  const digitos = cpf.replace(/\D/g, '');
  if (digitos.length !== 11) return cpf;
  return `***.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-**`;
}
