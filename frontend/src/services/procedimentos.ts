import { PROCEDIMENTOS_SEED } from '../data/procedimentosSeed';
import type { Procedimento } from '../types';
import { api, ApiError } from './api';

const ROTA_LISTAGEM = '/procedures/getall-procedures';

export interface ListaProcedimentos {
  procedimentos: Procedimento[];
  local: boolean;
}

export async function listarProcedimentos(): Promise<ListaProcedimentos> {
  try {
    const procedimentos = await api.get<Procedimento[]>(ROTA_LISTAGEM);
    return { procedimentos, local: false };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return { procedimentos: PROCEDIMENTOS_SEED, local: true };
    }
    throw e;
  }
}
