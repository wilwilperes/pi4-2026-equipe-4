import type {
  FormaPagamento,
  ServicoRealizado,
  TipoPaciente,
} from '@prisma/client';

export const APPOINTMENT_REPOSITORY_TOKEN = Symbol('IAppointmentRepository');

export interface CreateAppointmentData {
  dataAtendimento: Date;
  profissionalId: string;
  procedimentoId: string;
  procedimentoNome: string;
  atendenteId: string;
  pacienteId: string;
  pacienteNome: string;
  pacienteCpf: string;
  pacienteTipo: TipoPaciente;
  formaPagamento: FormaPagamento;
  valorBruto: number;
  taxaDesconto: number;
  usouInsumosClinica: boolean;
  percentualProfissional: number;
  valorProfissional: number;
  valorClinica: number;
}

export interface IAppointmentRepository {
  create(data: CreateAppointmentData): Promise<ServicoRealizado>;
}
