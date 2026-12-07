import { USUARIOS_SEED } from '../data/usuariosSeed';
import type { DadosUsuario, Funcao, Usuario } from '../types';
import { api, ApiError } from './api';

const ROTAS = {
  listar: '/admin/getall-users',
  cadastrar: '/admin/create-user',
  editar: (id: string) => `/admin/update-user/${id}`,
  desativar: (id: string) => `/admin/deactivate-user/${id}`,
  enviarFoto: (id: string) => `/admin/upload-user-photo/${id}`,
  removerFoto: (id: string) => `/admin/remove-user-photo/${id}`,
};

export const FUNCOES: { valor: Funcao; label: string; sigla: string }[] = [
  { valor: 'ADMIN', label: 'Administrador', sigla: 'Adm' },
  { valor: 'ATENDENTE', label: 'Recepção', sigla: 'Recepção' },
];

export function funcaoInfo(funcao: Funcao) {
  return FUNCOES.find((f) => f.valor === funcao) ?? FUNCOES[1];
}

const criadosLocais = new Map<string, Usuario>();
const alteradosLocais = new Map<string, Partial<Usuario>>();

function listaLocal(): Usuario[] {
  const todos = new Map<string, Usuario>();
  for (const u of [...USUARIOS_SEED, ...criadosLocais.values()]) todos.set(u.id, u);
  return [...todos.values()].map((u) => ({ ...u, ...alteradosLocais.get(u.id) }));
}

export interface ListaUsuarios {
  usuarios: Usuario[];
  local: boolean;
}

export async function listarUsuarios(): Promise<ListaUsuarios> {
  try {
    const usuarios = await api.get<Usuario[]>(ROTAS.listar);
    return { usuarios, local: false };
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return { usuarios: listaLocal(), local: true };
    }
    throw e;
  }
}

export async function buscarUsuario(id: string): Promise<Usuario | null> {
  const { usuarios } = await listarUsuarios();
  return usuarios.find((u) => u.id === id) ?? null;
}

export async function cadastrarUsuario(dados: DadosUsuario): Promise<Usuario> {
  const novo = await api.post<Usuario>(ROTAS.cadastrar, dados);
  criadosLocais.set(novo.id, novo);
  return novo;
}

export async function editarUsuario(id: string, dados: DadosUsuario): Promise<Usuario> {
  const atualizado = await api.patch<Usuario>(ROTAS.editar(id), dados);
  alteradosLocais.set(id, { ...alteradosLocais.get(id), nome: dados.nome, email: dados.email, funcoes: dados.funcoes });
  return atualizado;
}

export async function desativarUsuario(id: string): Promise<Usuario> {
  const atualizado = await api.patch<Usuario>(ROTAS.desativar(id));
  alteradosLocais.set(id, { ...alteradosLocais.get(id), ativo: false });
  return atualizado;
}

export function enviarFotoUsuario(id: string, arquivo: File): Promise<Usuario> {
  const dados = new FormData();
  dados.append('file', arquivo);
  return api.upload<Usuario>(ROTAS.enviarFoto(id), dados);
}

export function removerFotoUsuario(id: string): Promise<Usuario> {
  return api.delete<Usuario>(ROTAS.removerFoto(id));
}

export const SEM_ROTA_REATIVAR = 'Aguardando rota de reativação no backend';

export const PROPRIA_CONTA = 'Você não pode desativar a própria conta';

export const EMAIL_VALIDO =
  /^(?!\.)(?!.*\.\.)[A-Za-z0-9._%+-]{1,64}(?<!\.)@(?=.{4,253}$)(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

export function erroEmail(valor: string): string | null {
  const email = valor.trim();
  if (!email) return null;
  if (/\s/.test(email)) return 'O e-mail não pode conter espaços.';
  const partes = email.split('@');
  if (partes.length !== 2) return 'O e-mail deve conter um único “@”.';
  const [usuario, dominio] = partes;
  if (!usuario) return 'Informe o que vem antes do “@”.';
  if (!dominio) return 'Informe o domínio depois do “@” (ex.: integrare.com.br).';
  if (!dominio.includes('.')) return 'O domínio deve ter uma extensão (ex.: .com ou .com.br).';
  if (!EMAIL_VALIDO.test(email)) return 'Formato de e-mail inválido. Ex.: nome@integrare.com.br';
  return null;
}

export const SENHA_MAX = 72;

export const REQUISITOS_SENHA: { id: string; label: string; ok: (senha: string) => boolean }[] = [
  { id: 'tamanho', label: 'Mínimo de 8 caracteres', ok: (s) => s.length >= 8 },
  { id: 'maiuscula', label: '1 letra maiúscula', ok: (s) => /\p{Lu}/u.test(s) },
  { id: 'minuscula', label: '1 letra minúscula', ok: (s) => /\p{Ll}/u.test(s) },
  { id: 'numero', label: '1 número', ok: (s) => /\d/.test(s) },
];

export function senhaValida(senha: string): boolean {
  return REQUISITOS_SENHA.every((r) => r.ok(senha));
}
