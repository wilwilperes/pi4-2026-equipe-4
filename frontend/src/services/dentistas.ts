import type { DadosDentista, Profissional } from '../types';
import { api } from './api';

const ROTA_LISTAR = '/professionals/getall-professionals';
const ROTA_CADASTRAR = '/professionals/create-professional';

export async function listarDentistas(): Promise<Profissional[]> {
  return api.get<Profissional[]>(ROTA_LISTAR);
}

export async function buscarDentista(
  id: string,
): Promise<Profissional | null> {
  const dentistas = await listarDentistas();

  return dentistas.find((dentista) => dentista.id === id) ?? null;
}

export async function cadastrarDentista(
  dados: DadosDentista,
): Promise<Profissional> {
  return api.post<Profissional>(ROTA_CADASTRAR, dados);
}
