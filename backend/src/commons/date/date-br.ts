const PADRAO_DATA_BR = /^(\d{2})\/(\d{2})\/(\d{4})$/;

const diasNoMes = (ano: number, mes: number): number =>
  new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();

/**
 * Converte "DD/MM/AAAA" em Date no meridiano UTC.
 * Datas de atendimento são dia civil, não instante: usar meia-noite local
 * perde o dia ao formatar em UTC e vice-versa (host em UTC-3 mostra 09/11 para 10/11).
 * Retorna null para formato inválido ou inexistente (ex.: 31/02).
 */
export const parseDateBr = (valor: string): Date | null => {
  const partes = PADRAO_DATA_BR.exec(valor.trim());
  if (!partes) return null;

  const dia = Number(partes[1]);
  const mes = Number(partes[2]);
  const ano = Number(partes[3]);

  if (mes < 1 || mes > 12) return null;
  if (dia < 1 || dia > diasNoMes(ano, mes - 1)) return null;

  return new Date(Date.UTC(ano, mes - 1, dia));
};

/** Formata um Date de dia civil em "DD/MM/AAAA" usando somente getters UTC. */
export const formatDateBr = (data: Date): string => {
  const dia = String(data.getUTCDate()).padStart(2, '0');
  const mes = String(data.getUTCMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${data.getUTCFullYear()}`;
};
