import { ApiProperty } from '@nestjs/swagger';
import {
  type FormaPagamento,
  type Repasse,
  StatusPagamento,
  type StatusRepasse,
  type TipoPaciente,
} from '@prisma/client';
import { formatDateBr } from '../../commons/date/date-br.js';
import { roundCurrency } from '../../commons/currency/round-currency.js';
import { maskCpf } from '../../commons/cpf/mask-cpf.js';

export class RepasseListItemResponse {
  @ApiProperty({ example: '507f1f77bcf86cd799439099', description: 'ObjectId do repasse' })
  id: string;

  @ApiProperty({ example: '507f1f77bcf86cd799439014', description: 'ObjectId do serviço realizado' })
  servicoRealizadoId: string;

  @ApiProperty({ example: '10/11/2026' })
  dataAtendimento: string;

  @ApiProperty({ example: '28/11/2026' })
  dataGeracao: string;

  @ApiProperty({ example: { id: '507f1f77bcf86cd799439012', nome: 'Dr. João Souza' } })
  professional: { id: string; nome: string };

  @ApiProperty({ example: { id: '507f1f77bcf86cd799439013', nome: 'Eletrocardiograma' } })
  procedure: { id: string; nome: string };

  @ApiProperty({ example: 'Carlos Pereira' })
  pacienteNome: string;

  @ApiProperty({ example: 200.0 })
  valorBaseRecebido: number;

  @ApiProperty({ example: 50 })
  percentualAplicado: number;

  @ApiProperty({ example: 100.0 })
  valorProfissional: number;

  @ApiProperty({ example: 100.0 })
  valorClinica: number;

  @ApiProperty({ example: 'PENDENTE' })
  status: StatusRepasse;

  @ApiProperty({ example: null, nullable: true })
  dataPagamento: string | null;

  @ApiProperty({ example: 'PARTICULAR', description: 'Tipo do paciente do serviço' })
  pacienteTipo: string;

  @ApiProperty({ example: 'PIX', description: 'Forma de pagamento do serviço' })
  formaPagamento: string;

  @ApiProperty({ example: 150.0, description: 'Valor bruto do serviço' })
  valorBruto: number;

  @ApiProperty({ example: 0, description: 'Taxa de desconto (%) do serviço' })
  taxaDesconto: number;

  @ApiProperty({ example: 150.0, description: 'Valor líquido do serviço' })
  valorLiquido: number;
}

export class RepasseItemResponse {
  @ApiProperty({ example: '507f1f77bcf86cd799439099' })
  id: string;

  @ApiProperty({ example: 200.0 })
  valorBaseRecebido: number;

  @ApiProperty({ example: 50 })
  percentualAplicado: number;

  @ApiProperty({ example: 100.0 })
  valorProfissional: number;

  @ApiProperty({ example: 100.0 })
  valorClinica: number;

  @ApiProperty({ example: 'PENDENTE' })
  status: StatusRepasse;

  @ApiProperty({ example: '28/11/2026' })
  dataGeracao: string;

  @ApiProperty({ example: null, nullable: true })
  dataPagamento: string | null;

  static fromRepasse(repasse: Repasse): RepasseItemResponse {
    const item = new RepasseItemResponse();
    item.id = repasse.id;
    item.valorBaseRecebido = repasse.valorBaseRecebido;
    item.percentualAplicado = repasse.percentualAplicado;
    item.valorProfissional = repasse.valorProfissional;
    item.valorClinica = repasse.valorClinica;
    item.status = repasse.status;
    item.dataGeracao = formatDateBr(repasse.dataGeracao);
    item.dataPagamento = repasse.dataPagamento ? formatDateBr(repasse.dataPagamento) : null;
    return item;
  }
}

export class AppointmentResponse {
  @ApiProperty({ example: '507f1f77bcf86cd799439014' })
  id: string;

  @ApiProperty({ example: '10/11/2026' })
  dataAtendimento: string;

  @ApiProperty({
    example: { id: '507f1f77bcf86cd799439012', nome: 'Dr. João Souza' },
  })
  professional: { id: string; nome: string };

  @ApiProperty({
    example: { id: '507f1f77bcf86cd799439013', nome: 'Eletrocardiograma' },
  })
  procedure: { id: string; nome: string };

  @ApiProperty({ example: '507f1f77bcf86cd799439011' })
  pacienteId: string;

  @ApiProperty({ example: 'Carlos Pereira' })
  pacienteNome: string;

  @ApiProperty({ example: '***.222.333-**' })
  pacienteCpf: string;

  @ApiProperty({ example: 'PARTICULAR' })
  pacienteTipo: TipoPaciente;

  @ApiProperty({ example: 'PIX' })
  formaPagamento: FormaPagamento;

  @ApiProperty({ example: 200.0 })
  valorBruto: number;

  @ApiProperty({ example: 10 })
  taxaDesconto: number;

  @ApiProperty({ example: 180.0 })
  valorLiquido: number;

  @ApiProperty({ example: 0.0 })
  valorPago: number;

  @ApiProperty({ example: 'PENDENTE' })
  statusPagamento: StatusPagamento;

  @ApiProperty({ example: false, description: 'Indica se o cliente/paciente já quitou integralmente o pagamento do procedimento.' })
  clienteQuitou: boolean;

  @ApiProperty({ example: true })
  insumosClinica: boolean;

  @ApiProperty({ example: 50 })
  percentualAplicado: number;

  @ApiProperty({ example: 90.0 })
  valorProfissional: number;

  @ApiProperty({ example: 90.0 })
  valorClinica: number;

  @ApiProperty({ example: 'PENDENTE' })
  statusRepasse: StatusRepasse;

  @ApiProperty({ example: null, nullable: true })
  dataRepasse: string | null;

  @ApiProperty({ example: false })
  cancelado: boolean;

  @ApiProperty({ type: [RepasseItemResponse], required: false })
  repasses?: RepasseItemResponse[];

  static fromAppointment(
    appointment: {
      id: string;
      dataAtendimento: Date;
      profissionalId: string;
      procedimentoId: string;
      procedimentoSnapshot: { nome: string };
      pacienteId: string;
      pacienteSnapshot: { nome: string; cpf: string; tipo: TipoPaciente };
      pagamento: {
        forma: FormaPagamento;
        valorBruto: number;
        taxaDesconto: number;
        status?: StatusPagamento;
        valorPago?: number | null;
      };
      regraAplicada: {
        usouInsumosClinica: boolean;
        porcentagemProfissional: number;
      };
      financeiroCalculado: { valorProfissional: number; valorClinica: number };
      statusRepasse: StatusRepasse;
      dataRepasse: Date | null;
      cancelado?: boolean;
      repasses?: Repasse[];
    },
    professionalName: string,
  ): AppointmentResponse {
    const valorBruto = appointment.pagamento.valorBruto;
    const taxaDesconto = appointment.pagamento.taxaDesconto;

    const response = new AppointmentResponse();
    response.id = appointment.id;
    response.dataAtendimento = formatDateBr(appointment.dataAtendimento);
    response.professional = {
      id: appointment.profissionalId,
      nome: professionalName,
    };
    response.procedure = {
      id: appointment.procedimentoId,
      nome: appointment.procedimentoSnapshot.nome,
    };
    response.pacienteId = appointment.pacienteId;
    response.pacienteNome = appointment.pacienteSnapshot.nome;
    response.pacienteCpf = maskCpf(appointment.pacienteSnapshot.cpf);
    response.pacienteTipo = appointment.pacienteSnapshot.tipo;
    response.formaPagamento = appointment.pagamento.forma;
    response.valorBruto = valorBruto;
    response.taxaDesconto = taxaDesconto;
    response.valorLiquido = roundCurrency(
      valorBruto - (valorBruto * taxaDesconto) / 100,
    );
    response.valorPago = appointment.pagamento.valorPago ?? 0;
    response.statusPagamento = appointment.pagamento.status ?? 'PENDENTE';
    response.clienteQuitou = (appointment.pagamento.status === StatusPagamento.PAGO);
    response.insumosClinica = appointment.regraAplicada.usouInsumosClinica;
    response.percentualAplicado =
      appointment.regraAplicada.porcentagemProfissional;
    response.valorProfissional =
      appointment.financeiroCalculado.valorProfissional;
    response.valorClinica = appointment.financeiroCalculado.valorClinica;
    response.statusRepasse = appointment.statusRepasse;
    response.dataRepasse = appointment.dataRepasse
      ? formatDateBr(appointment.dataRepasse)
      : null;
    response.cancelado = appointment.cancelado ?? false;
    if (appointment.repasses && Array.isArray(appointment.repasses)) {
      response.repasses = appointment.repasses.map((r) => RepasseItemResponse.fromRepasse(r));
    }
    return response;
  }
}
