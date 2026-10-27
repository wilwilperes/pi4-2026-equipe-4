import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { StatusRepasse } from '@prisma/client';
import { roundCurrency } from '../../commons/currency/round-currency.js';
import { formatDateBr, parseDateBr } from '../../commons/date/date-br.js';
import { Response } from '../../commons/response/response.js';
import {
  buildFixtureServices,
  FIXTURE_PROFESSIONALS,
  type FixtureService,
} from '../data/finance.fixtures.js';
import type {
  FinancialReportQuery,
  ListServicesQuery,
  PayTransferDto,
  PendingTransfersQuery,
  ProfessionalServicesQuery,
} from '../DTOs/finance-query.dto.js';
import type {
  FinancialReportResult,
  PayTransferResult,
  PendingTransfersResult,
  ProfessionalServicesResult,
  ServiceListResult,
} from '../DTOs/finance-response.dto.js';
import type { IFinanceService } from '../interfaces/finance.service.interface.js';

interface Filters {
  inicio?: string;
  fim?: string;
  profissionalId?: string;
  procedimentoId?: string;
  statusRepasse?: StatusRepasse;
}

/** Implementação com dados fixos (em memória); reinicia ao reiniciar a API. */
@Injectable()
export class FinanceService implements IFinanceService {
  private readonly services: FixtureService[] = buildFixtureServices();

  listServices(query: ListServicesQuery): Response<ServiceListResult> {
    const encontrados = this.filter(query);
    const servicos = encontrados.map((s) => ({
      id: s.id,
      dataAtendimento: formatDateBr(s.dataAtendimento),
      professional: s.professional,
      procedure: s.procedure,
      pacienteNome: s.pacienteNome,
      valorLiquido: s.valorLiquido,
      percentualAplicado: s.percentualAplicado,
      valorProfissional: s.valorProfissional,
      valorClinica: s.valorClinica,
      statusRepasse: s.statusRepasse,
      dataRepasse: s.dataRepasse ? formatDateBr(s.dataRepasse) : null,
    }));
    const vazio = servicos.length === 0;
    return Response.Ok<ServiceListResult>(
      {
        total: servicos.length,
        servicos,
        ...(vazio && {
          mensagem: 'Não há registros para os filtros aplicados',
        }),
      },
      'Histórico de serviços listado com sucesso.',
    );
  }

  listByProfessional(
    professionalId: string,
    query: ProfessionalServicesQuery,
  ): Response<ProfessionalServicesResult> {
    const professional = FIXTURE_PROFESSIONALS.find(
      (p) => p.id === professionalId,
    );
    if (!professional) {
      throw new NotFoundException({
        codigo: 'DENTISTA_NAO_ENCONTRADO',
        mensagem: 'Dentista não encontrado.',
      });
    }
    const servicos = this.filter({
      ...query,
      profissionalId: professionalId,
    }).map((s) => ({
      id: s.id,
      dataAtendimento: formatDateBr(s.dataAtendimento),
      procedure: s.procedure,
      valorProfissional: s.valorProfissional,
      valorClinica: s.valorClinica,
      statusRepasse: s.statusRepasse,
      dataRepasse: s.dataRepasse ? formatDateBr(s.dataRepasse) : null,
    }));
    const vazio = servicos.length === 0;
    return Response.Ok<ProfessionalServicesResult>(
      {
        professional,
        total: servicos.length,
        servicos,
        ...(vazio && {
          mensagem: 'Não há serviços realizados para o dentista selecionado',
        }),
      },
      'Serviços do dentista listados com sucesso.',
    );
  }

  listPendingTransfers(
    query: PendingTransfersQuery,
  ): Response<PendingTransfersResult> {
    const servicos = this.filter({ ...query, statusRepasse: 'PENDENTE' }).map(
      (s) => ({
        id: s.id,
        dataAtendimento: formatDateBr(s.dataAtendimento),
        professional: s.professional,
        procedure: s.procedure,
        valorProfissional: s.valorProfissional,
        statusRepasse: s.statusRepasse,
      }),
    );
    const vazio = servicos.length === 0;
    return Response.Ok<PendingTransfersResult>(
      {
        total: servicos.length,
        servicos,
        ...(vazio && { mensagem: 'Não há repasses pendentes' }),
      },
      'Repasses pendentes listados com sucesso.',
    );
  }

  payTransfer(id: string, dto: PayTransferDto): Response<PayTransferResult> {
    const servico = this.services.find((s) => s.id === id);
    if (!servico) {
      throw new NotFoundException({
        codigo: 'SERVICO_NAO_ENCONTRADO',
        mensagem: 'Serviço não encontrado.',
      });
    }
    if (servico.statusRepasse === 'PAGO') {
      throw new ConflictException({
        codigo: 'REPASSE_JA_PAGO',
        mensagem: 'Este repasse já foi quitado',
      });
    }
    if (servico.statusRepasse === 'ESTORNADO') {
      throw new ConflictException({
        codigo: 'REPASSE_ESTORNADO',
        mensagem: 'Este repasse foi estornado e não pode ser quitado',
      });
    }

    const data =
      dto.dataRepasse === undefined
        ? this.today()
        : this.parseDateOrFail(dto.dataRepasse, 'dataRepasse');

    servico.statusRepasse = 'PAGO';
    servico.dataRepasse = data;

    return Response.Ok<PayTransferResult>(
      { id, statusRepasse: 'PAGO', dataRepasse: formatDateBr(data) },
      'Repasse quitado com sucesso.',
    );
  }

  financialReport(
    query: FinancialReportQuery,
  ): Response<FinancialReportResult> {
    const inicio = this.parseDateOrFail(query.inicio, 'inicio');
    const fim = this.parseDateOrFail(query.fim, 'fim');
    if (inicio > fim) {
      throw new BadRequestException({
        codigo: 'PERIODO_INVALIDO',
        mensagem: 'A data inicial não pode ser maior que a data final.',
      });
    }

    const servicos = this.filter(query);
    const soma = (valores: number[]): number =>
      roundCurrency(valores.reduce((total, v) => total + v, 0));

    const resultado: FinancialReportResult = {
      periodo: { inicio: query.inicio, fim: query.fim },
      quantidadeServicos: servicos.length,
      totalLiquido: soma(servicos.map((s) => s.valorLiquido)),
      totalClinica: soma(servicos.map((s) => s.valorClinica)),
      totalProfissionais: soma(servicos.map((s) => s.valorProfissional)),
      totalRepassesPagos: soma(
        servicos
          .filter((s) => s.statusRepasse === 'PAGO')
          .map((s) => s.valorProfissional),
      ),
      totalRepassesPendentes: soma(
        servicos
          .filter((s) => s.statusRepasse === 'PENDENTE')
          .map((s) => s.valorProfissional),
      ),
    };
    if (servicos.length === 0) {
      resultado.mensagem =
        'Não existem serviços realizados no período selecionado';
    }
    return Response.Ok<FinancialReportResult>(
      resultado,
      'Relatório financeiro gerado com sucesso.',
    );
  }

  private filter(filters: Filters): FixtureService[] {
    const inicio = filters.inicio
      ? this.parseDateOrFail(filters.inicio, 'inicio')
      : null;
    const fim = filters.fim ? this.parseDateOrFail(filters.fim, 'fim') : null;
    if (inicio && fim && inicio > fim) {
      throw new BadRequestException({
        codigo: 'PERIODO_INVALIDO',
        mensagem: 'A data inicial não pode ser maior que a data final.',
      });
    }

    return this.services.filter(
      (s) =>
        (!inicio || s.dataAtendimento >= inicio) &&
        (!fim || s.dataAtendimento <= fim) &&
        (!filters.profissionalId ||
          s.professional.id === filters.profissionalId) &&
        (!filters.procedimentoId ||
          s.procedure.id === filters.procedimentoId) &&
        (!filters.statusRepasse || s.statusRepasse === filters.statusRepasse),
    );
  }

  private parseDateOrFail(valor: string, campo: string): Date {
    const data = parseDateBr(valor);
    if (!data) {
      throw new BadRequestException({
        codigo: 'DATA_INVALIDA',
        mensagem: `${campo} deve estar no formato DD/MM/AAAA.`,
      });
    }
    return data;
  }

  private today(): Date {
    const agora = new Date();
    return new Date(
      Date.UTC(agora.getFullYear(), agora.getMonth(), agora.getDate()),
    );
  }
}
