export interface EmailJobMetadata {
  tipo?: string;
  profissionalId?: string;
  profissionalNome?: string;
  periodo?: { inicio: string; fim: string };
  adminUserId?: string;
}

export interface EmailJobData {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  from?: string;
  metadata?: EmailJobMetadata;
}
