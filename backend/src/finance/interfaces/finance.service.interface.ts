import type { Response } from '../../commons/response/response.js';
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

export const FINANCE_SERVICE_TOKEN = Symbol('IFinanceService');

export interface IFinanceService {
  listServices(query: ListServicesQuery): Response<ServiceListResult>;
  listByProfessional(
    professionalId: string,
    query: ProfessionalServicesQuery,
  ): Response<ProfessionalServicesResult>;
  listPendingTransfers(
    query: PendingTransfersQuery,
  ): Response<PendingTransfersResult>;
  payTransfer(id: string, dto: PayTransferDto): Response<PayTransferResult>;
  financialReport(
    query: FinancialReportQuery,
  ): Promise<Response<FinancialReportResult>>;
}
