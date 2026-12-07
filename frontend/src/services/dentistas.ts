import type { ContratoProfissional, DadosBancarios, DadosDentista, Profissional } from '../types';
import { api } from './api';

const ROTAS = {
  listar: '/professionals/getall-professionals',
  listarAtivos: '/professionals/get-all-activated-professionals',
  buscar: (id: string) => `/professionals/get-professional/${id}`,
  cadastrar: '/professionals/create-professional',
  editar: (id: string) => `/professionals/update-professional/${id}`,
  ativar: (id: string) => `/professionals/activate-professional/${id}`,
  desativar: (id: string) => `/professionals/deactivate-professional/${id}`,
  regra: (id: string, procedimentoId: string) => `/professionals/${id}/repasses/${procedimentoId}`,
  enviarFoto: (id: string) => `/professionals/upload-professional-photo/${id}`,
  removerFoto: (id: string) => `/professionals/remove-professional-photo/${id}`,
};

export interface DadosCadastraisDentista {
  nome: string;
  email: string;
  cro: string;
  especialidade: string[];
  dadosBancarios: DadosBancarios | null;
}

export async function listarDentistas(): Promise<Profissional[]> {
  return api.get<Profissional[]>(ROTAS.listar);
}

export function listarDentistasAtivos(): Promise<Profissional[]> {
  return api.get<Profissional[]>(ROTAS.listarAtivos);
}

export function buscarDentista(id: string): Promise<Profissional> {
  return api.get<Profissional>(ROTAS.buscar(id));
}

export async function cadastrarDentista(
  dados: DadosDentista,
): Promise<Profissional> {
  return api.post<Profissional>(ROTAS.cadastrar, dados);
}

export function editarDentista(id: string, dados: DadosCadastraisDentista): Promise<Profissional> {
  return api.patch<Profissional>(ROTAS.editar(id), dados);
}

export function alterarStatusDentista(id: string, ativar: boolean): Promise<{ id: string; ativo: boolean }> {
  return api.patch<{ id: string; ativo: boolean }>(ativar ? ROTAS.ativar(id) : ROTAS.desativar(id));
}

export function enviarFotoDentista(id: string, arquivo: File): Promise<Profissional> {
  const dados = new FormData();
  dados.append('file', arquivo);
  return api.upload<Profissional>(ROTAS.enviarFoto(id), dados);
}

export function removerFotoDentista(id: string): Promise<Profissional> {
  return api.delete<Profissional>(ROTAS.removerFoto(id));
}

export function salvarRegraRepasse(id: string, contrato: ContratoProfissional): Promise<unknown> {
  return api.put(ROTAS.regra(id, contrato.procedimentoId), {
    percentualPadrao: contrato.porcentagemPadrao,
    percentualComInsumoClinica: contrato.porcentagemComInsumoClinica,
  });
}

export function removerRegraRepasse(id: string, procedimentoId: string): Promise<unknown> {
  return api.delete(ROTAS.regra(id, procedimentoId));
}

function limparBancarios(dados?: DadosBancarios | null): DadosBancarios | null {
  if (!dados) return null;
  const preenchidos = Object.entries(dados).filter(([, valor]) => Boolean(valor?.trim()));
  return preenchidos.length > 0 ? Object.fromEntries(preenchidos) : null;
}

export interface ResultadoEdicaoDentista {
  falhas: { procedimentoId: string; mensagem: string }[];
}

export async function salvarEdicaoDentista(
  atual: Profissional,
  dados: DadosDentista,
): Promise<ResultadoEdicaoDentista> {
  const cadastrais: DadosCadastraisDentista = {
    nome: dados.nome,
    email: dados.email,
    cro: dados.cro,
    especialidade: dados.especialidade,
    dadosBancarios: limparBancarios(dados.dadosBancarios),
  };
  const anteriores: DadosCadastraisDentista = {
    nome: atual.nome,
    email: atual.email ?? '',
    cro: atual.cro,
    especialidade: atual.especialidade,
    dadosBancarios: limparBancarios(atual.dadosBancarios),
  };

  if (JSON.stringify(cadastrais) !== JSON.stringify(anteriores)) {
    await editarDentista(atual.id, cadastrais);
  }

  const contratosAtuais = new Map((atual.contratos ?? []).map((c) => [c.procedimentoId, c]));
  const novosIds = new Set(dados.contratos.map((c) => c.procedimentoId));

  const operacoes: { procedimentoId: string; executar: () => Promise<unknown> }[] = [
    ...[...contratosAtuais.keys()]
      .filter((procedimentoId) => !novosIds.has(procedimentoId))
      .map((procedimentoId) => ({
        procedimentoId,
        executar: () => removerRegraRepasse(atual.id, procedimentoId),
      })),
    ...dados.contratos
      .filter((contrato) => {
        const anterior = contratosAtuais.get(contrato.procedimentoId);
        return (
          !anterior ||
          anterior.porcentagemPadrao !== contrato.porcentagemPadrao ||
          anterior.porcentagemComInsumoClinica !== contrato.porcentagemComInsumoClinica
        );
      })
      .map((contrato) => ({
        procedimentoId: contrato.procedimentoId,
        executar: () => salvarRegraRepasse(atual.id, contrato),
      })),
  ];

  const falhas: ResultadoEdicaoDentista['falhas'] = [];
  for (const operacao of operacoes) {
    try {
      await operacao.executar();
    } catch (e) {
      falhas.push({
        procedimentoId: operacao.procedimentoId,
        mensagem: e instanceof Error ? e.message : 'Erro desconhecido.',
      });
    }
  }

  return { falhas };
}
