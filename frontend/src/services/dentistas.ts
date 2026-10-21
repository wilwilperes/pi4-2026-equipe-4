import type { DadosDentista, Profissional } from '../types';
import { api } from './api';

const ROTA_LISTAR = '/professionals/getall-professionals';
const STORAGE_KEY = 'integrare.dentistas.local';

interface ProfessionalApiResponse {
  id: string;
  nome: string;
  cro: string;
  especialidade: string;
  ativo: boolean;
}

interface LocalDentistas {
  criados: Profissional[];
  alteracoes: Record<string, Partial<Profissional>>;
}

function lerDadosLocais(): LocalDentistas {
  let texto: string | null;
  try {
    texto = localStorage.getItem(STORAGE_KEY);
  } catch {
    throw new Error('Não foi possível acessar os dados locais dos dentistas neste navegador.');
  }
  if (!texto) return { criados: [], alteracoes: {} };

  try {
    const dados: unknown = JSON.parse(texto);
    if (
      typeof dados === 'object' &&
      dados !== null &&
      'criados' in dados &&
      Array.isArray(dados.criados) &&
      'alteracoes' in dados &&
      typeof dados.alteracoes === 'object' &&
      dados.alteracoes !== null
    ) {
      return dados as LocalDentistas;
    }
  } catch {
    throw new Error('Os dados locais dos dentistas estão inválidos. Limpe os dados do navegador e tente novamente.');
  }
  throw new Error('Os dados locais dos dentistas estão inválidos. Limpe os dados do navegador e tente novamente.');
}

function salvarDadosLocais(dados: LocalDentistas): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
  } catch {
    throw new Error('Não foi possível salvar os dados do dentista neste navegador.');
  }
}

function normalizarProfissional(profissional: ProfessionalApiResponse): Profissional {
  return {
    ...profissional,
    email: '',
    observacoes: null,
    fotoPerfil: null,
    porcentagemRepasse: 0,
    procedimentoIds: [],
    quantidadesRealizadas: [],
  };
}

export async function listarDentistas(): Promise<Profissional[]> {
  const profissionais = await api.get<ProfessionalApiResponse[]>(ROTA_LISTAR);
  const locais = lerDadosLocais();
  const lista = new Map(
    profissionais.map((profissional) => {
      const base = normalizarProfissional(profissional);
      return [base.id, { ...base, ...locais.alteracoes[base.id] }];
    }),
  );
  for (const profissional of locais.criados) lista.set(profissional.id, profissional);
  return [...lista.values()];
}

export async function buscarDentista(id: string): Promise<Profissional | null> {
  const dentistas = await listarDentistas();
  return dentistas.find((dentista) => dentista.id === id) ?? null;
}

export function cadastrarDentista(dados: DadosDentista): Promise<Profissional> {
  const locais = lerDadosLocais();
  const novo: Profissional = {
    ...dados,
    id: `local-${crypto.randomUUID()}`,
    ativo: true,
    quantidadesRealizadas: dados.procedimentoIds.map((procedimentoId) => ({
      procedimentoId,
      quantidade: 0,
    })),
  };
  salvarDadosLocais({ ...locais, criados: [...locais.criados, novo] });
  return Promise.resolve(novo);
}

export async function editarDentista(id: string, dados: DadosDentista): Promise<Profissional> {
  const dentista = await buscarDentista(id);
  if (!dentista) throw new Error('Dentista não encontrado.');

  const atualizado: Profissional = {
    ...dentista,
    ...dados,
    quantidadesRealizadas: dados.procedimentoIds.map((procedimentoId) => ({
      procedimentoId,
      quantidade:
        dentista.quantidadesRealizadas.find((item) => item.procedimentoId === procedimentoId)?.quantidade ?? 0,
    })),
  };
  const locais = lerDadosLocais();
  if (id.startsWith('local-')) {
    salvarDadosLocais({
      ...locais,
      criados: locais.criados.map((item) => item.id === id ? atualizado : item),
    });
  } else {
    salvarDadosLocais({
      ...locais,
      alteracoes: { ...locais.alteracoes, [id]: atualizado },
    });
  }
  return atualizado;
}

export async function desativarDentista(id: string): Promise<Profissional> {
  const dentista = await buscarDentista(id);
  if (!dentista) throw new Error('Dentista não encontrado.');
  const atualizado = { ...dentista, ativo: false };
  const locais = lerDadosLocais();
  if (id.startsWith('local-')) {
    salvarDadosLocais({
      ...locais,
      criados: locais.criados.map((item) => item.id === id ? atualizado : item),
    });
  } else {
    salvarDadosLocais({
      ...locais,
      alteracoes: { ...locais.alteracoes, [id]: { ativo: false } },
    });
  }
  return atualizado;
}

export const AVISO_DENTISTAS_LOCAL =
  'Atualmente só se permite apenas listar dentistas. Cadastros, edições e desativações ficam salvos neste navegador.';
