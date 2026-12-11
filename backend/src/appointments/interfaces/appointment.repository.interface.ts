import type {
  FormaPagamento,
  Prisma,
  Repasse,
  ServicoRealizado,
  StatusPagamento,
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
  pacienteId?: string;
}

export type AppointmentWithRelations = Prisma.ServicoRealizadoGetPayload<{
  include: {
    profissional: { select: { id: true; nome: true } };
    procedimentoRef: { select: { id: true; nome: true } };
    repasses: true;
  };
}>;

export interface RevertPayoutData {
  motivo: string;
  estornadoPorId: string;
  dataHora: Date;
}

export interface UpdateServicePaymentData {
  valorPago: number;
  formaPagamento: FormaPagamento;
  statusPagamento: StatusPagamento;
  dataPagamento: Date;
  valorProfissional: number;
  valorClinica: number;
  statusRepasse?: StatusRepasse;
}

export interface CreateRepasseData {
  servicoRealizadoId: string;
  profissionalId: string;
  valorBaseRecebido: number;
  percentualAplicado: number;
  valorProfissional: number;
  valorClinica: number;
  status?: StatusRepasse;
  dataGeracao: Date;
  dataPagamento?: Date;
}

export type RepasseWithRelations = Prisma.RepasseGetPayload<{
  include: {
    profissional: { select: { id: true, nome: true } };
    servicoRealizado: {
      select: {
        id: true;
        dataAtendimento: true;
        pacienteSnapshot: true;
        procedimentoSnapshot: true;
        pagamento: true;
      };
    };
  };
}>;

export interface IAppointmentRepository {
  create(data: CreateAppointmentData): Promise<ServicoRealizado>;
  findMany(filters: AppointmentFilters): Promise<AppointmentWithRelations[]>;
  findPending(filters: Omit<AppointmentFilters, 'statusRepasse'>): Promise<AppointmentWithRelations[]>;
  findPendingRepasses(filters: { inicio?: Date; fim?: Date; profissionalId?: string }): Promise<RepasseWithRelations[]>;
  findById(id: string): Promise<AppointmentWithRelations | null>;
  cancel(id: string): Promise<ServicoRealizado>;
  markAsPaid(id: string, dataRepasse: Date): Promise<ServicoRealizado>;
  revertPayout(id: string, data: RevertPayoutData): Promise<ServicoRealizado>;
  updatePayment(id: string, data: UpdateServicePaymentData): Promise<ServicoRealizado>;
  createRepasse(data: CreateRepasseData): Promise<Repasse>;
  findRepasseById(id: string): Promise<Repasse | null>;
  markRepasseAsPaid(id: string, dataPagamento: Date): Promise<Repasse>;
  findRepassesByServico(servicoRealizadoId: string): Promise<Repasse[]>;
}
