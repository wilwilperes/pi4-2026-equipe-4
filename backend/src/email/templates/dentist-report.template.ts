import type { AppointmentResponse } from '../../appointments/DTOs/appointment-response.dto.js';

export interface DentistReportTemplateData {
  dentista: {
    nome: string;
    cro: string;
  };
  periodo: {
    inicio: string;
    fim: string;
  };
  totais: {
    totalAtendimentos: number;
    totalLiquido: number;
    totalProfissional: number;
    totalPago: number;
    totalPendente: number;
  };
  servicos: AppointmentResponse[];
}

function formatMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function renderDentistReportHtml(data: DentistReportTemplateData): string {
  const { dentista, periodo, totais, servicos } = data;

  const linhasTabela = servicos
    .map((s) => {
      let statusColor = '#f59e0b';
      let statusLabel = 'Pendente';
      if (s.statusRepasse === 'PAGO') {
        statusColor = '#10b981';
        statusLabel = 'Pago';
      } else if (s.statusRepasse === 'ESTORNADO') {
        statusColor = '#ef4444';
        statusLabel = 'Estornado';
      }

      return `
        <tr style="border-bottom: 1px solid #e5e7eb;">
          <td style="padding: 10px 12px; font-size: 14px;">${s.dataAtendimento}</td>
          <td style="padding: 10px 12px; font-size: 14px;">${s.pacienteNome} <span style="color: #6b7280; font-size: 12px;">(${s.pacienteCpf})</span></td>
          <td style="padding: 10px 12px; font-size: 14px;">${s.procedure.nome}</td>
          <td style="padding: 10px 12px; font-size: 14px; text-align: right;">${formatMoeda(s.valorLiquido)}</td>
          <td style="padding: 10px 12px; font-size: 14px; text-align: center;">${s.percentualAplicado}%</td>
          <td style="padding: 10px 12px; font-size: 14px; text-align: right; font-weight: 600;">${formatMoeda(s.valorProfissional)}</td>
          <td style="padding: 10px 12px; font-size: 13px; text-align: center;">
            <span style="background-color: ${statusColor}15; color: ${statusColor}; padding: 3px 8px; border-radius: 9999px; font-weight: 600;">
              ${statusLabel}
            </span>
          </td>
        </tr>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8">
      <title>Relatório Financeiro de Atendimentos</title>
    </head>
    <body style="margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; color: #111827;">
      <div style="max-width: 720px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
        
        <!-- Topo / Header -->
        <div style="background-color: #0d9488; color: #ffffff; padding: 24px 32px;">
          <h1 style="margin: 0 0 8px 0; font-size: 22px; font-weight: 700;">Clínica Integrare</h1>
          <p style="margin: 0; font-size: 15px; opacity: 0.95;">Resumo Financeiro de Atendimentos e Repasses</p>
        </div>

        <div style="padding: 32px;">
          <!-- Informações do Profissional -->
          <div style="margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #e5e7eb;">
            <p style="margin: 0 0 4px 0; font-size: 16px;">Olá, <strong>${dentista.nome}</strong> (CRO: ${dentista.cro})</p>
            <p style="margin: 0; font-size: 14px; color: #4b5563;">
              Abaixo apresentamos o resumo consolidado dos seus atendimentos e repasses referentes ao período de <strong>${periodo.inicio}</strong> a <strong>${periodo.fim}</strong>.
            </p>
          </div>

          <!-- Cards de Resumo -->
          <div style="display: flex; gap: 12px; margin-bottom: 28px; flex-wrap: wrap;">
            <div style="flex: 1 1 140px; background-color: #f3f4f6; padding: 16px; border-radius: 8px;">
              <span style="font-size: 12px; color: #6b7280; text-transform: uppercase; font-weight: 600;">Atendimentos</span>
              <div style="font-size: 22px; font-weight: 700; color: #111827; margin-top: 4px;">${totais.totalAtendimentos}</div>
            </div>
            <div style="flex: 1 1 140px; background-color: #f3f4f6; padding: 16px; border-radius: 8px;">
              <span style="font-size: 12px; color: #6b7280; text-transform: uppercase; font-weight: 600;">Total Serviços</span>
              <div style="font-size: 20px; font-weight: 700; color: #111827; margin-top: 4px;">${formatMoeda(totais.totalLiquido)}</div>
            </div>
            <div style="flex: 1 1 140px; background-color: #ecfdf5; padding: 16px; border-radius: 8px; border: 1px solid #a7f3d0;">
              <span style="font-size: 12px; color: #047857; text-transform: uppercase; font-weight: 600;">Repasses Pagos</span>
              <div style="font-size: 20px; font-weight: 700; color: #065f46; margin-top: 4px;">${formatMoeda(totais.totalPago)}</div>
            </div>
            <div style="flex: 1 1 140px; background-color: #fffbeb; padding: 16px; border-radius: 8px; border: 1px solid #fde68a;">
              <span style="font-size: 12px; color: #b45309; text-transform: uppercase; font-weight: 600;">Repasses Pendentes</span>
              <div style="font-size: 20px; font-weight: 700; color: #92400e; margin-top: 4px;">${formatMoeda(totais.totalPendente)}</div>
            </div>
          </div>

          <!-- Tabela de Serviços -->
          <h2 style="font-size: 16px; font-weight: 700; margin: 0 0 12px 0;">Detalhamento dos Atendimentos</h2>
          <div style="overflow-x: auto; border: 1px solid #e5e7eb; border-radius: 8px;">
            <table style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background-color: #f9fafb; border-bottom: 2px solid #e5e7eb; color: #4b5563; font-size: 13px;">
                  <th style="padding: 10px 12px;">Data</th>
                  <th style="padding: 10px 12px;">Paciente</th>
                  <th style="padding: 10px 12px;">Procedimento</th>
                  <th style="padding: 10px 12px; text-align: right;">Líquido</th>
                  <th style="padding: 10px 12px; text-align: center;">%</th>
                  <th style="padding: 10px 12px; text-align: right;">Repasse</th>
                  <th style="padding: 10px 12px; text-align: center;">Status</th>
                </tr>
              </thead>
              <tbody>
                ${linhasTabela}
              </tbody>
            </table>
          </div>

          <!-- Rodapé -->
          <div style="margin-top: 32px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 13px; color: #6b7280; text-align: center;">
            <p style="margin: 0 0 4px 0;">Este é um e-mail gerado automaticamente pelo sistema de gestão da <strong>Clínica Integrare</strong>.</p>
            <p style="margin: 0;">Em caso de dúvidas sobre os lançamentos, entre em contato com a administração da clínica.</p>
          </div>
        </div>

      </div>
    </body>
    </html>
  `;
}

export function renderDentistReportText(data: DentistReportTemplateData): string {
  const { dentista, periodo, totais, servicos } = data;
  const servicosTexto = servicos
    .map(
      (s) =>
        `- ${s.dataAtendimento} | ${s.pacienteNome} | ${s.procedure.nome} | Líquido: ${formatMoeda(s.valorLiquido)} | Repasse: ${formatMoeda(s.valorProfissional)} (${s.statusRepasse})`,
    )
    .join('\n');

  return `
Relatório Financeiro - Clínica Integrare
Profissional: ${dentista.nome} (CRO: ${dentista.cro})
Período: ${periodo.inicio} a ${periodo.fim}

Resumo:
- Quantidade de atendimentos: ${totais.totalAtendimentos}
- Total líquido dos serviços: ${formatMoeda(totais.totalLiquido)}
- Repasses Pagos: ${formatMoeda(totais.totalPago)}
- Repasses Pendentes: ${formatMoeda(totais.totalPendente)}

Atendimentos:
${servicosTexto}

Em caso de dúvidas, contate a administração da clínica.
  `.trim();
}

export function renderAdminFailureNotificationHtml(data: {
  dentistaNome: string;
  dentistaEmail: string;
  periodo: { inicio: string; fim: string };
  motivoErro: string;
  tentativas: number;
}): string {
  return `
    <div style="font-family: sans-serif; line-height: 1.5; color: #111;">
      <h2 style="color: #ef4444;">[ALERTA] Falha no Envio de Relatório ao Dentista</h2>
      <p>O sistema tentou enviar o relatório financeiro periódico para o dentista abaixo, porém todas as <strong>${data.tentativas} tentativas falharam</strong>.</p>
      <ul>
        <li><strong>Dentista:</strong> ${data.dentistaNome}</li>
        <li><strong>E-mail:</strong> ${data.dentistaEmail}</li>
        <li><strong>Período:</strong> ${data.periodo.inicio} a ${data.periodo.fim}</li>
        <li><strong>Erro retornado:</strong> ${data.motivoErro}</li>
      </ul>
      <p>Uma pendência foi registrada nos logs de auditoria do sistema para acompanhamento.</p>
    </div>
  `;
}
