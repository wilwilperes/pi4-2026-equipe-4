import type { DadosProcedimento, Procedimento } from '../types';
import { api } from './api';

const ROTAS = {
  listar: '/procedures/getall-procedures',
  cadastrar: '/procedures/create-procedure',
  editar: (id: string) => `/procedures/update-procedure/${id}`,
  excluir: (id: string) => `/procedures/delete-procedure/${id}`,
};

export function listarProcedimentos(): Promise<Procedimento[]> {
  return api.get<Procedimento[]>(ROTAS.listar);
}

export async function buscarProcedimento(id: string): Promise<Procedimento | null> {
  const lista = await listarProcedimentos();
  return lista.find((p) => p.id === id) ?? null;
}

export function cadastrarProcedimento(dados: DadosProcedimento): Promise<Procedimento> {
  return api.post<Procedimento>(ROTAS.cadastrar, dados);
}

export function editarProcedimento(id: string, dados: DadosProcedimento): Promise<Procedimento> {
  return api.patch<Procedimento>(ROTAS.editar(id), dados);
}

export function excluirProcedimento(id: string): Promise<void> {
  return api.delete<void>(ROTAS.excluir(id));
}

export function parseValorBr(texto: string): number | null {
  const limpo = texto.trim().replace(/\s|R\$/g, '');
  if (!limpo) return null;
  const normalizado = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) return null;
  return Number(normalizado);
}

export function formatValorBr(n: number): string {
  return n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
