export interface EmailJobData {
  to: string;
  subject: string;
  text?: string;
  html?: string;
  from?: string;
}
