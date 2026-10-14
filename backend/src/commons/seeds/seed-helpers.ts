import {
  FormaPagamento,
  Funcao,
  StatusPagamento,
  StatusRepasse,
  TipoPaciente,
} from '@prisma/client';
import { compare, hash } from 'bcrypt';

export const OBJECT_ID_PREFIXES = {
  usuario: '65000000000000000000',
  profissional: '66000000000000000000',
  procedimento: '67000000000000000000',
  paciente: '68000000000000000000',
  servico: '69000000000000000000',
};

export type ObjectIdKind = keyof typeof OBJECT_ID_PREFIXES;

export const SENHA_TESTE = 'teste@123';

export function cleanCode(value: unknown): string {
  return String(value).trim();
}

export function objectIdFromCode(kind: ObjectIdKind, value: unknown): string {
  const code = cleanCode(value);
  const match = code.match(/(\d+)$/);

  if (!match) {
    throw new Error(`[seed] Código inválido para ${kind}: ${code}`);
  }

  const suffix = match[1].padStart(4, '0');
  const id = `${OBJECT_ID_PREFIXES[kind]}${suffix}`;

  if (!/^[0-9a-f]{24}$/i.test(id)) {
    throw new Error(`[seed] ObjectId gerado é inválido: ${id}`);
  }

  return id;
}

export function nullableDate(value: unknown): Date | null {
  if (
    value === null ||
    value === undefined ||
    value === '' ||
    String(value).trim().toLowerCase() === 'null'
  ) {
    return null;
  }

  return new Date(value as string);
}

export function required<T>(map: Map<string, T>, key: unknown, label: string): T {
  const value = map.get(cleanCode(key));

  if (!value) {
    throw new Error(`[seed] ${label} não encontrado para o código ${key}.`);
  }

  return value;
}

export function parseFuncoes(value: string): Funcao[] {
  const funcoes = JSON.parse(value);

  return funcoes.map((funcao: string) => {
    if (funcao === 'ADMIN') return Funcao.ADMIN;
    if (funcao === 'ATENDENTE') return Funcao.ATENDENTE;

    throw new Error(`[seed] Função de usuário inválida: ${funcao}`);
  });
}

export function parseFormaPagamento(value: unknown): FormaPagamento {
  const normalized = String(value).trim().toUpperCase();

  const formas: Record<string, FormaPagamento> = {
    PIX: FormaPagamento.PIX,
    DINHEIRO: FormaPagamento.DINHEIRO,
    'CARTÃO DÉBITO': FormaPagamento.CARTAO_DEBITO,
    'CARTAO DEBITO': FormaPagamento.CARTAO_DEBITO,
    'CARTÃO CRÉDITO': FormaPagamento.CARTAO_CREDITO,
    'CARTAO CREDITO': FormaPagamento.CARTAO_CREDITO,
    CONVÊNIO: FormaPagamento.CONVENIO,
    CONVENIO: FormaPagamento.CONVENIO,
    BOLETO: FormaPagamento.BOLETO,
  };

  const forma = formas[normalized];

  if (!forma) {
    throw new Error(`[seed] Forma de pagamento inválida: ${value}`);
  }

  return forma;
}

export function parseTipoPaciente(value: unknown): TipoPaciente {
  const normalized = String(value).trim().toUpperCase();

  if (normalized === 'PARTICULAR') return TipoPaciente.PARTICULAR;
  if (normalized === 'CONVENIO' || normalized === 'CCONVENIO') {
    return TipoPaciente.CONVENIO;
  }

  throw new Error(`[seed] Tipo de paciente inválido: ${value}`);
}

export function parseStatusPagamento(value: unknown): StatusPagamento {
  const normalized = String(value).trim().toUpperCase();

  if (normalized === 'PENDENTE') return StatusPagamento.PENDENTE;
  if (normalized === 'PARCIAL') return StatusPagamento.PARCIAL;
  if (normalized === 'PAGO') return StatusPagamento.PAGO;

  throw new Error(`[seed] Status de pagamento inválido: ${value}`);
}

export function parseStatusRepasse(value: unknown): StatusRepasse {
  const normalized = String(value).trim().toUpperCase();

  if (normalized === 'PENDENTE') return StatusRepasse.PENDENTE;
  if (normalized === 'PAGO') return StatusRepasse.PAGO;
  if (normalized === 'ESTORNADO') return StatusRepasse.ESTORNADO;

  throw new Error(`[seed] Status de repasse inválido: ${value}`);
}

export async function resolvePasswordHash(row: {
  _id: string;
  senha_hash: string;
  salt: string;
}): Promise<string> {
  const spreadsheetHash = row.senha_hash;

  try {
    if (await compare(SENHA_TESTE, spreadsheetHash)) {
      return spreadsheetHash;
    }
  } catch {
    console.warn(
      `[seed] Hash de ${row._id} é inválido e será regenerado com o salt informado.`,
    );
    return hash(SENHA_TESTE, row.salt);
  }

  console.warn(
    `[seed] Hash de ${row._id} não corresponde à senha de teste. ` +
      'O hash será regenerado usando o salt informado.',
  );

  return hash(SENHA_TESTE, row.salt);
}
