import type { Response } from '../../commons/response/response.js';
import type {
  DentistEmailPendencyItem,
  DentistReportSummaryResult,
  SendDentistReportsDto,
} from '../DTOs/send-dentist-reports.dto.js';

export const DENTIST_REPORT_SERVICE_TOKEN = Symbol('IDentistReportService');

export interface IDentistReportService {
  sendManualReports(
    dto: SendDentistReportsDto,
    adminUserId: string,
  ): Promise<Response<DentistReportSummaryResult>>;

  sendAutomaticMonthlyReports(): Promise<DentistReportSummaryResult>;

  listEmailPendencies(): Promise<Response<DentistEmailPendencyItem[]>>;
}
