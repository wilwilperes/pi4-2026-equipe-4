import type {
  FormaPagamento,
  Prisma,
  ServicoRealizado,
  StatusRepasse,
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

export interface AppointmentFilters {
  inicio?: Date;
  fim?: Date;
  profissionalId?: string;
  procedimentoId?: string;
  statusRepasse?: StatusRepasse;
}

export type AppointmentWithRelations = Prisma.ServicoRealizadoGetPayload<{
  include: {
    profissional: { select: { id: true; nome: true } };
    procedimentoRef: { select: { id: true; nome: true } };
  };
}>;

export interface IAppointmentRepository {
  create(data: CreateAppointmentData): Promise<ServicoRealizado>;
  findMany(filters: AppointmentFilters): Promise<AppointmentWithRelations[]>;
  findPending(filters: Omit<AppointmentFilters, 'statusRepasse'>): Promise<AppointmentWithRelations[]>;
}
