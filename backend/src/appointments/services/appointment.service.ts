import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { StatusPagamento, StatusRepasse } from '@prisma/client';
import type { DailyClosingQueryDto } from '../DTOs/daily-closing-query.dto.js';
import type { FinancialReportQueryDto } from '../DTOs/financial-report-query.dto.js';
import type { RegisterServicePaymentDto } from '../DTOs/register-service-payment.dto.js';
import type { DailyClosingResult, FinancialReportResult } from '../interfaces/appointment.service.interface.js';
import { parseDateBr, formatDateBr } from '../../commons/date/date-br.js';
import type { AppointmentHistoryQueryDto } from '../DTOs/appointment-history-query.dto.js';
import type { PatientAppointmentsQueryDto } from '../DTOs/patient-appointments-query.dto.js';
import type { RevertPayoutDto } from '../DTOs/revert-payout.dto.js';
import { roundCurrency } from '../../commons/currency/round-currency.js';
import { Response } from '../../commons/response/response.js';
import { CreateAppointmentDto } from '../DTOs/create-appointment.dto.js';
import { AppointmentResponse, RepasseListItemResponse } from '../DTOs/appointment-response.dto.js';
import type {
  AppointmentIdentifiers,
  IAppointmentService,
} from '../interfaces/appointment.service.interface.js';
import {
  PROCEDURE_REPOSITORY_TOKEN,
  type IProcedureRepository,
} from '../../procedures/interfaces/procedure.repository.interface.js';
import {
  PROFESSIONAL_REPOSITORY_TOKEN,
  type IProfessionalRepository,
} from '../../professionals/interfaces/professional.repository.interface.js';
import {
  PATIENT_REPOSITORY_TOKEN,
  type IPatientRepository,
} from '../../patients/interfaces/patient.repository.interface.js';
import {
  APPOINTMENT_REPOSITORY_TOKEN,
  type IAppointmentRepository,
  type AppointmentFilters,
} from '../interfaces/appointment.repository.interface.js';

@Injectable()
export class AppointmentService implements IAppointmentService {
  constructor(
    @Inject(APPOINTMENT_REPOSITORY_TOKEN)
    private readonly appointmentRepository: IAppointmentRepository,
    @Inject(PROFESSIONAL_REPOSITORY_TOKEN)
    private readonly professionalRepository: IProfessionalRepository,
    @Inject(PROCEDURE_REPOSITORY_TOKEN)
    private readonly procedureRepository: IProcedureRepository,
    @Inject(PATIENT_REPOSITORY_TOKEN)
    private readonly patientRepository: IPatientRepository,
  ) {}

  async create(
    dto: CreateAppointmentDto,
    atendenteId: string,
    ids: AppointmentIdentifiers,
  ): Promise<Response<AppointmentResponse>> {
    const dataAtendimento = parseDateBr(dto.dataAtendimento);
    if (!dataAtendimento) {
      throw new BadRequestException({
        codigo: 'DATA_INVALIDA',
        mensagem: 'Data de atendimento inexistente. Use o formato DD/MM/AAAA.',
      });
    }

    const professional = await this.professionalRepository.findById(
      ids.profissionalId,
    );
    if (!professional) {
      throw new NotFoundException({ codigo: 'PROFISSIONAL_NAO_ENCONTRADO', mensagem: 'Profissional não encontrado.' });
    }

    const procedure = await this.procedureRepository.findById(
      ids.procedimentoId,
    );
    if (!procedure) {
      throw new NotFoundException({ codigo: 'PROCEDIMENTO_NAO_ENCONTRADO', mensagem: 'Procedimento não encontrado.' });
    }

    const patient = await this.patientRepository.findById(ids.pacienteId);
    if (!patient) {
      throw new NotFoundException({ codigo: 'PACIENTE_NAO_ENCONTRADO', mensagem: 'Paciente não encontrado.' });
    }

    if (!professional.ativo) {
      throw new UnprocessableEntityException({
        codigo: 'PROFISSIONAL_INATIVO',
        mensagem: 'Profissional inativo não pode receber novos serviços.',
      });
    }
    if (!procedure.ativo) {
      throw new UnprocessableEntityException({
        codigo: 'PROCEDIMENTO_INATIVO',
        mensagem: 'Procedimento inativo não pode ser usado em novos serviços.',
      });
    }

    const regra = professional.contratos.find(
      (contrato) => contrato.procedimentoId === ids.procedimentoId,
    );
    if (!regra) {
      throw new UnprocessableEntityException({
        codigo: 'REGRA_REPASSE_NAO_CONFIGURADA',
        mensagem: 'É necessário configurar o repasse do profissional para este procedimento.',
      });
    }

    const percentuaisValidos = [
      regra.porcentagemPadrao,
      regra.porcentagemComInsumoClinica,
    ].every((percentual) => Number.isFinite(percentual) && percentual >= 0 && percentual <= 100);
    if (!percentuaisValidos) {
      throw new UnprocessableEntityException({
        codigo: 'REGRA_REPASSE_INVALIDA',
        mensagem: 'Os percentuais cadastrados para esta regra devem estar entre 0 e 100.',
      });
    }

    const percentualAplicado = dto.insumosClinica
      ? regra.porcentagemComInsumoClinica
      : regra.porcentagemPadrao;
    const valorBrutoEfetivo =
      dto.valorBruto !== undefined ? dto.valorBruto : procedure.valorBase;
    const valorLiquido = roundCurrency(
      valorBrutoEfetivo - (valorBrutoEfetivo * dto.taxaDesconto) / 100,
    );
    const valorProfissional = roundCurrency(
      (valorLiquido * percentualAplicado) / 100,
    );

    const appointment = await this.appointmentRepository.create({
      dataAtendimento,
      profissionalId: professional.id,
      procedimentoId: procedure.id,
      procedimentoNome: procedure.nome,
      atendenteId,
      pacienteId: patient.id,
      pacienteNome: patient.nome,
      pacienteCpf: patient.cpf,
      pacienteTipo: dto.pacienteTipo,
      formaPagamento: dto.formaPagamento,
      valorBruto: valorBrutoEfetivo,
      taxaDesconto: dto.taxaDesconto,
      usouInsumosClinica: dto.insumosClinica,
      percentualProfissional: percentualAplicado,
      valorProfissional,
      valorClinica: roundCurrency(valorLiquido - valorProfissional),
    });

    return Response.Created<AppointmentResponse>(
      AppointmentResponse.fromAppointment(appointment, professional.nome),
      'Serviço registrado com sucesso.',
    );
  }

  async getHistory(
    query: AppointmentHistoryQueryDto,
  ): Promise<Response<{ total: number; servicos: AppointmentResponse[]; mensagem?: string }>> {
    const filters = this.toFilters(query);
    const records = await this.appointmentRepository.findMany(filters);
    const servicos = records.map((record) =>
      AppointmentResponse.fromAppointment(record, record.profissional.nome),
    );
    return Response.Ok(
      {
        total: servicos.length,
        servicos,
        ...(servicos.length === 0 ? { mensagem: 'Não há registros para os filtros aplicados.' } : {}),
      },
      'Histórico de serviços consultado com sucesso.',
    );
  }

  async getPendingRepasse(
    query: AppointmentHistoryQueryDto,
  ): Promise<Response<{ total: number; repasses: RepasseListItemResponse[]; mensagem?: string }>> {
    const filters = this.toFilters(query);
    const periodo = {
      ...(filters.inicio ? { inicio: filters.inicio } : {}),
      ...(filters.fim ? { fim: filters.fim } : {}),
      ...(filters.profissionalId ? { profissionalId: filters.profissionalId } : {}),
    };
    const [records, servicosPendentes] = await Promise.all([
      this.appointmentRepository.findPendingRepasses(periodo),
      this.appointmentRepository.findPending(periodo),
    ]);

    const itens: Array<{ data: Date; item: RepasseListItemResponse }> = records.map((record) => {
      const item = new RepasseListItemResponse();
      item.id = record.id;
      item.servicoRealizadoId = record.servicoRealizadoId;
      item.dataAtendimento = formatDateBr(record.servicoRealizado.dataAtendimento);
      item.dataGeracao = formatDateBr(record.dataGeracao);
      item.professional = {
        id: record.profissional.id,
        nome: record.profissional.nome,
      };
      item.procedure = {
        id: record.servicoRealizado.procedimentoSnapshot.procedimentoId,
        nome: record.servicoRealizado.procedimentoSnapshot.nome,
      };
      item.pacienteNome = record.servicoRealizado.pacienteSnapshot.nome;
      const pagamento = record.servicoRealizado.pagamento;
      item.pacienteTipo = record.servicoRealizado.pacienteSnapshot.tipo;
      item.formaPagamento = pagamento.forma;
      item.valorBruto = pagamento.valorBruto;
      item.taxaDesconto = pagamento.taxaDesconto;
      item.valorLiquido = roundCurrency(pagamento.valorBruto - (pagamento.valorBruto * pagamento.taxaDesconto) / 100);
      item.valorBaseRecebido = record.valorBaseRecebido;
      item.percentualAplicado = record.percentualAplicado;
      item.valorProfissional = record.valorProfissional;
      item.valorClinica = record.valorClinica;
      item.status = record.status;
      item.dataPagamento = record.dataPagamento ? formatDateBr(record.dataPagamento) : null;
      return { data: record.dataGeracao, item };
    });

    // Serviços com repasse PENDENTE que ainda não têm parcelas na collection de
    // repasses (ex.: registrados antes da collection existir ou vindos dos seeds)
    // também precisam aparecer, senão nunca podem ser pagos pela tela.
    for (const servico of servicosPendentes) {
      if ((servico.repasses ?? []).length > 0) continue;
      const resumo = AppointmentResponse.fromAppointment(servico, servico.profissional.nome);
      const item = new RepasseListItemResponse();
      item.id = servico.id;
      item.servicoRealizadoId = servico.id;
      item.dataAtendimento = resumo.dataAtendimento;
      item.dataGeracao = resumo.dataAtendimento;
      item.professional = resumo.professional;
      item.procedure = resumo.procedure;
      item.pacienteNome = resumo.pacienteNome;
      item.pacienteTipo = resumo.pacienteTipo;
      item.formaPagamento = resumo.formaPagamento;
      item.valorBruto = resumo.valorBruto;
      item.taxaDesconto = resumo.taxaDesconto;
      item.valorLiquido = resumo.valorLiquido;
      item.valorBaseRecebido = resumo.valorLiquido;
      item.percentualAplicado = resumo.percentualAplicado;
      item.valorProfissional = resumo.valorProfissional;
      item.valorClinica = resumo.valorClinica;
      item.status = StatusRepasse.PENDENTE;
      item.dataPagamento = null;
      itens.push({ data: servico.dataAtendimento, item });
    }

    const repasses = itens
      .sort((a, b) => b.data.getTime() - a.data.getTime())
      .map(({ item }) => item);

    return Response.Ok(
      {
        total: repasses.length,
        repasses,
        ...(repasses.length === 0 ? { mensagem: 'Não há repasses pendentes.' } : {}),
      },
      'Repasses pendentes consultados com sucesso.',
    );
  }

  async findById(id: string): Promise<Response<AppointmentResponse>> {
    const record = await this.appointmentRepository.findById(id);
    if (!record) {
      throw new NotFoundException({
        codigo: 'SERVICO_NAO_ENCONTRADO',
        mensagem: 'Serviço realizado não encontrado.',
      });
    }
    return Response.Ok(
      AppointmentResponse.fromAppointment(record, record.profissional.nome),
      'Serviço consultado com sucesso.',
    );
  }

  async getHistoryByPatient(
    pacienteId: string,
    query: PatientAppointmentsQueryDto,
  ): Promise<Response<{ total: number; servicos: AppointmentResponse[]; mensagem?: string }>> {
    const patient = await this.patientRepository.findById(pacienteId);
    if (!patient) {
      throw new NotFoundException({
        codigo: 'PACIENTE_NAO_ENCONTRADO',
        mensagem: 'Paciente não encontrado.',
      });
    }

    const filters = this.toFilters({
      inicio: query.inicio,
      fim: query.fim,
      pacienteId,
    });
    const records = await this.appointmentRepository.findMany(filters);
    const servicos = records.map((record) =>
      AppointmentResponse.fromAppointment(record, record.profissional.nome),
    );
    return Response.Ok(
      {
        total: servicos.length,
        servicos,
        ...(servicos.length === 0 ? { mensagem: 'Não há registros para o paciente informado.' } : {}),
      },
      'Histórico do paciente consultado com sucesso.',
    );
  }

  async cancel(id: string): Promise<Response<{ id: string; cancelado: boolean }>> {
    const record = await this.appointmentRepository.findById(id);
    if (!record) {
      throw new NotFoundException({
        codigo: 'SERVICO_NAO_ENCONTRADO',
        mensagem: 'Serviço realizado não encontrado.',
      });
    }
    if (record.cancelado) {
      throw new UnprocessableEntityException({
        codigo: 'SERVICO_JA_CANCELADO',
        mensagem: 'O serviço já se encontra cancelado.',
      });
    }
    if (record.statusRepasse === StatusRepasse.PAGO) {
      throw new UnprocessableEntityException({
        codigo: 'REPASSE_JA_PAGO_NAO_PODE_CANCELAR',
        mensagem: 'Não é possível cancelar um serviço cujo repasse já foi pago.',
      });
    }

    await this.appointmentRepository.cancel(id);
    return Response.Ok(
      { id, cancelado: true },
      'Serviço cancelado com sucesso.',
    );
  }

  async payRepasse(id: string): Promise<Response<AppointmentResponse>> {
    // O id pode ser de um repasse (parcela gerada por pagamento do paciente)
    // ou do próprio serviço realizado (serviços sem parcelas registradas).
    const repasse = await this.appointmentRepository.findRepasseById(id);
    const servicoId = repasse ? repasse.servicoRealizadoId : id;

    const record = await this.appointmentRepository.findById(servicoId);
    if (!record) {
      throw new NotFoundException({
        codigo: 'REPASSE_NAO_ENCONTRADO',
        mensagem: 'Repasse não encontrado.',
      });
    }
    if (record.cancelado) {
      throw new UnprocessableEntityException({
        codigo: 'SERVICO_CANCELADO',
        mensagem: 'Não é possível pagar o repasse de um serviço cancelado.',
      });
    }

    const repassesDoServico = await this.appointmentRepository.findRepassesByServico(servicoId);
    const pendentes = repassesDoServico.filter((r) => r.status === StatusRepasse.PENDENTE);

    let aPagar: typeof pendentes;
    if (repasse) {
      if (repasse.status !== StatusRepasse.PENDENTE) {
        throw new UnprocessableEntityException({
          codigo: 'REPASSE_NAO_ESTA_PENDENTE',
          mensagem: 'Apenas repasses com status PENDENTE podem ser marcados como pagos.',
        });
      }
      aPagar = pendentes.filter((r) => r.id === repasse.id);
      if (aPagar.length === 0) aPagar = [repasse];
    } else {
      if (pendentes.length === 0 && record.statusRepasse !== StatusRepasse.PENDENTE) {
        throw new UnprocessableEntityException({
          codigo: 'REPASSE_NAO_ESTA_PENDENTE',
          mensagem: 'Apenas repasses com status PENDENTE podem ser marcados como pagos.',
        });
      }
      aPagar = pendentes;
    }

    const dataPagamento = new Date();
    for (const r of aPagar) {
      await this.appointmentRepository.markRepasseAsPaid(r.id, dataPagamento);
    }

    // O sistema não controla saldo devedor do paciente: o repasse é calculado
    // sobre o valor efetivamente recebido. Quando não sobra parcela pendente,
    // o repasse do serviço está quitado e o status precisa ser persistido.
    const idsPagos = new Set(aPagar.map((r) => r.id));
    const aindaTemPendente = pendentes.some((r) => !idsPagos.has(r.id));
    if (!aindaTemPendente) {
      await this.appointmentRepository.markAsPaid(servicoId, dataPagamento);
    }

    const updated = (await this.appointmentRepository.findById(servicoId)) ?? record;
    const repassesAtualizados = await this.appointmentRepository.findRepassesByServico(servicoId);

    return Response.Ok(
      AppointmentResponse.fromAppointment(
        {
          ...updated,
          statusRepasse: aindaTemPendente ? StatusRepasse.PENDENTE : StatusRepasse.PAGO,
          dataRepasse: aindaTemPendente ? updated.dataRepasse : (updated.dataRepasse ?? dataPagamento),
          repasses: repassesAtualizados,
        },
        record.profissional.nome,
      ),
      'Repasse marcado como pago com sucesso.',
    );
  }

  async revertRepasse(
    id: string,
    dto: RevertPayoutDto,
    userId: string,
  ): Promise<Response<AppointmentResponse>> {
    const record = await this.appointmentRepository.findById(id);
    if (!record) {
      throw new NotFoundException({
        codigo: 'SERVICO_NAO_ENCONTRADO',
        mensagem: 'Serviço realizado não encontrado.',
      });
    }
    if (record.statusRepasse !== StatusRepasse.PAGO) {
      throw new UnprocessableEntityException({
        codigo: 'REPASSE_NAO_PAGO',
        mensagem: 'Apenas repasses com status PAGO podem ser estornados.',
      });
    }

    const updated = await this.appointmentRepository.revertPayout(id, {
      motivo: dto.motivo,
      estornadoPorId: userId,
      dataHora: new Date(),
    });

    return Response.Ok(
      AppointmentResponse.fromAppointment(
        {
          ...updated,
          pacienteSnapshot: updated.pacienteSnapshot,
          procedimentoSnapshot: updated.procedimentoSnapshot,
          pagamento: updated.pagamento,
          regraAplicada: updated.regraAplicada,
          financeiroCalculado: updated.financeiroCalculado,
        },
        record.profissional.nome,
      ),
      'Repasse estornado com sucesso.',
    );
  }

  async getFinancialReport(query: FinancialReportQueryDto): Promise<Response<FinancialReportResult>> {
    const filters = this.toFilters({ inicio: query.inicio, fim: query.fim, profissionalId: query.profissionalId });
    const records = await this.appointmentRepository.findMany(filters);
    const servicos = records.map((record) =>
      AppointmentResponse.fromAppointment(record, record.profissional.nome),
    );

    let totalLiquido = 0;
    let totalClinica = 0;
    let totalProfissionais = 0;
    let totalRepassesPagos = 0;
    let totalRepassesPendentes = 0;

    for (const s of servicos) {
      totalLiquido += s.valorLiquido;
      if (s.statusRepasse === StatusRepasse.ESTORNADO) {
        totalClinica += s.valorClinica + s.valorProfissional;
      } else {
        totalClinica += s.valorClinica;
        totalProfissionais += s.valorProfissional;
        if (s.statusRepasse === StatusRepasse.PAGO) {
          totalRepassesPagos += s.valorProfissional;
        } else if (s.statusRepasse === StatusRepasse.PENDENTE) {
          totalRepassesPendentes += s.valorProfissional;
        }
      }
    }

    const resultado: FinancialReportResult = {
      periodo: { inicio: query.inicio, fim: query.fim },
      quantidadeServicos: servicos.length,
      totalLiquido: roundCurrency(totalLiquido),
      totalClinica: roundCurrency(totalClinica),
      totalProfissionais: roundCurrency(totalProfissionais),
      totalRepassesPagos: roundCurrency(totalRepassesPagos),
      totalRepassesPendentes: roundCurrency(totalRepassesPendentes),
      servicos,
      ...(servicos.length === 0 ? { mensagem: 'Não existem serviços realizados no período selecionado.' } : {}),
    };

    return Response.Ok<FinancialReportResult>(resultado, 'Relatório financeiro gerado com sucesso.');
  }

  async getDailyClosing(query: DailyClosingQueryDto): Promise<Response<DailyClosingResult>> {
    const relatorio = (
      await this.getFinancialReport({ inicio: query.data, fim: query.data, profissionalId: query.profissionalId })
    ).data as FinancialReportResult;

    const resultado: DailyClosingResult = {
      data: query.data,
      profissional: {
        id: query.profissionalId,
        nome: relatorio.servicos[0]?.professional.nome ?? null,
      },
      quantidadeAtendimentos: relatorio.quantidadeServicos,
      totalGerado: relatorio.totalLiquido,
      valorLiquidoRepasse: relatorio.totalProfissionais,
      atendimentos: relatorio.servicos.map((s) => ({
        id: s.id,
        procedimento: s.procedure.nome,
        paciente: s.pacienteNome,
        valorServico: s.valorLiquido,
        valorRepasse: s.statusRepasse === StatusRepasse.ESTORNADO ? 0 : s.valorProfissional,
        statusRepasse: s.statusRepasse,
      })),
      ...(relatorio.quantidadeServicos === 0
        ? { mensagem: 'Não existem atendimentos deste dentista na data selecionada.' }
        : {}),
    };

    return Response.Ok<DailyClosingResult>(resultado, 'Fechamento diário gerado com sucesso.');
  }

  async registerPayment(
    id: string,
    dto: RegisterServicePaymentDto,
  ): Promise<Response<AppointmentResponse>> {
    const record = await this.appointmentRepository.findById(id);
    if (!record) {
      throw new NotFoundException({
        codigo: 'SERVICO_NAO_ENCONTRADO',
        mensagem: 'Serviço realizado não encontrado.',
      });
    }

    if (record.cancelado) {
      throw new UnprocessableEntityException({
        codigo: 'SERVICO_CANCELADO',
        mensagem: 'Não é possível registrar pagamento para um serviço cancelado.',
      });
    }

    const valorBruto = record.pagamento.valorBruto;
    const taxaDesconto = record.pagamento.taxaDesconto;
    const valorLiquido = roundCurrency(valorBruto - (valorBruto * taxaDesconto) / 100);

    const valorPagoAtual = record.pagamento.valorPago ?? 0;
    if (record.pagamento.status === StatusPagamento.PAGO || valorPagoAtual >= valorLiquido) {
      throw new UnprocessableEntityException({
        codigo: 'SERVICO_JA_QUITADO',
        mensagem: 'O valor deste serviço já foi integralmente quitado.',
      });
    }

    const novoValorPagoTotal = roundCurrency(valorPagoAtual + dto.valorPago);
    if (novoValorPagoTotal > valorLiquido) {
      throw new BadRequestException({
        codigo: 'VALOR_EXCEDE_TOTAL',
        mensagem: `O valor informado excede o saldo restante a pagar de R$ ${roundCurrency(valorLiquido - valorPagoAtual)}.`,
      });
    }

    let dataPagamento = new Date();
    if (dto.dataPagamento) {
      const parsed = parseDateBr(dto.dataPagamento);
      if (!parsed) {
        throw new BadRequestException({
          codigo: 'DATA_INVALIDA',
          mensagem: 'Data de pagamento deve usar o formato DD/MM/AAAA.',
        });
      }
      dataPagamento = parsed;
    }

    const statusPagamento =
      novoValorPagoTotal >= valorLiquido
        ? StatusPagamento.PAGO
        : StatusPagamento.PARCIAL;

    const percentualProfissional = record.regraAplicada.porcentagemProfissional;
    const novoValorProfissional = roundCurrency((novoValorPagoTotal * percentualProfissional) / 100);
    const novoValorClinica = roundCurrency(novoValorPagoTotal - novoValorProfissional);

    const valorParcelaProfissional = roundCurrency((dto.valorPago * percentualProfissional) / 100);
    const valorParcelaClinica = roundCurrency(dto.valorPago - valorParcelaProfissional);

    await this.appointmentRepository.createRepasse({
      servicoRealizadoId: id,
      profissionalId: record.profissionalId,
      valorBaseRecebido: dto.valorPago,
      percentualAplicado: percentualProfissional,
      valorProfissional: valorParcelaProfissional,
      valorClinica: valorParcelaClinica,
      status: StatusRepasse.PENDENTE,
      dataGeracao: dataPagamento,
    });

    const updated = await this.appointmentRepository.updatePayment(id, {
      valorPago: novoValorPagoTotal,
      formaPagamento: dto.formaPagamento,
      statusPagamento,
      dataPagamento,
      valorProfissional: novoValorProfissional,
      valorClinica: novoValorClinica,
      statusRepasse: StatusRepasse.PENDENTE,
    });

    const repasses = await this.appointmentRepository.findRepassesByServico(id);

    const response = AppointmentResponse.fromAppointment(
      {
        ...updated,
        pacienteSnapshot: updated.pacienteSnapshot,
        procedimentoSnapshot: updated.procedimentoSnapshot,
        pagamento: updated.pagamento,
        regraAplicada: updated.regraAplicada,
        financeiroCalculado: updated.financeiroCalculado,
        statusRepasse: StatusRepasse.PENDENTE,
        repasses,
      },
      record.profissional.nome,
    );

    return Response.Ok(response, 'Pagamento registrado com sucesso.');
  }

  private toFilters(
    query: Partial<AppointmentHistoryQueryDto> & { pacienteId?: string },
  ): AppointmentFilters {
    const inicio = query.inicio ? parseDateBr(query.inicio) : undefined;
    const fimDia = query.fim ? parseDateBr(query.fim) : undefined;

    if (query.inicio && !inicio) {
      throw new BadRequestException({ codigo: 'DATA_INVALIDA', mensagem: 'A data inicial deve ser uma data real no formato DD/MM/AAAA.' });
    }
    if (query.fim && !fimDia) {
      throw new BadRequestException({ codigo: 'DATA_INVALIDA', mensagem: 'A data final deve ser uma data real no formato DD/MM/AAAA.' });
    }

    let fim: Date | undefined;
    if (fimDia) {
      fim = new Date(Date.UTC(fimDia.getUTCFullYear(), fimDia.getUTCMonth(), fimDia.getUTCDate() + 1) - 1);
    }
    if (inicio && fim && inicio.getTime() > fim.getTime()) {
      throw new BadRequestException({ codigo: 'PERIODO_INVALIDO', mensagem: 'A data inicial deve ser anterior ou igual à data final.' });
    }

    return {
      ...(inicio ? { inicio } : {}),
      ...(fim ? { fim } : {}),
      ...(query.profissionalId ? { profissionalId: query.profissionalId } : {}),
      ...(query.procedimentoId ? { procedimentoId: query.procedimentoId } : {}),
      ...(query.pacienteId ? { pacienteId: query.pacienteId } : {}),
      ...(query.statusRepasse ? { statusRepasse: query.statusRepasse } : {}),
    };
  }
}
