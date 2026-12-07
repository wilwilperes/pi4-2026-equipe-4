import { api } from './api';

export const MSG_SENHA_REDEFINIDA = 'Senha redefinida com sucesso.';

export async function solicitarCodigo(email: string): Promise<void> {
  await api.post<null>('/auth/forgot-password', { email });
}

export async function verificarCodigo(email: string, code: string): Promise<string> {
  const { resetToken } = await api.post<{ resetToken: string }>('/auth/verify-reset-code', { email, code });
  return resetToken;
}

export async function redefinirSenha(resetToken: string, newPassword: string): Promise<void> {
  await api.post<null>('/auth/reset-password', { resetToken, newPassword });
}
