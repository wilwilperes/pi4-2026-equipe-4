import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import {
  cleanCode,
  nullableDate,
  objectIdFromCode,
  parseFormaPagamento,
  parseStatusPagamento,
  parseStatusRepasse,
  parseTipoPaciente,
  required,
} from './seed-helpers.ts';
import { usersData } from './users.seed.ts';
import { professionalsData } from './professionals.seed.ts';
import { proceduresData } from './procedures.seed.ts';
import { patientsData } from './patients.seed.ts';

export const appointmentsData = [
  {
    _id: 'SR01',
    data_atendimento: '2026-09-20T10:00:00Z',
    profissional_id: 'PROF01   ',
    atendente_id: 'U03',
    procedimento_id: 'PROC07',
    paciente_id: 'PAC01',
    paciente_tipo: 'PARTICULAR',
    status_repasse: 'PENDENTE',
    data_repasse: 'null',
  },
  {
    _id: 'SR02',
    data_atendimento: '2026-09-21T11:00:00Z',
    profissional_id: 'PROF02',
    atendente_id: 'U03',
    procedimento_id: 'PROC04',
    paciente_id: 'PAC02',
    paciente_tipo: 'PARTICULAR',
    status_repasse: 'PENDENTE',
    data_repasse: 'null',
  },
  {
    _id: 'SR03',
    data_atendimento: '2026-09-22T09:30:00Z',
    profissional_id: 'PROF05',
    atendente_id: 'U04',
    procedimento_id: 'PROC01',
    paciente_id: 'PAC03',
    paciente_tipo: 'CCONVENIO',
    status_repasse: 'PAGO',
    data_repasse: '2026-09-30T17:00:00Z',
  },
  {
    _id: 'SR04',
    data_atendimento: '2026-09-23T14:00:00Z',
    profissional_id: 'PROF05',
    atendente_id: 'U03',
    procedimento_id: 'PROC02',
    paciente_id: 'PAC04',
    paciente_tipo: 'PARTICULAR',
    status_repasse: 'PAGO',
    data_repasse: '2026-09-30T17:00:00Z',
  },
  {
    _id: 'SR05',
    data_atendimento: '2026-09-24T15:30:00Z',
    profissional_id: 'PROF04',
    atendente_id: 'U04',
    procedimento_id: 'PROC06',
    paciente_id: 'PAC05',
    paciente_tipo: 'PARTICULAR',
    status_repasse: 'PENDENTE',
    data_repasse: 'null',
  },
  {
    _id: 'SR06',
    data_atendimento: '2026-09-25T16:00:00Z',
    profissional_id: 'PROF03',
    atendente_id: 'U03',
    procedimento_id: 'PROC08',
    paciente_id: 'PAC06',
    paciente_tipo: 'PARTICULAR',
    status_repasse: 'PAGO',
    data_repasse: '2026-09-30T17:00:00Z',
  },
  {
    _id: 'SR07',
    data_atendimento: '2026-09-26T08:30:00Z',
    profissional_id: 'PROF06',
    atendente_id: 'U04',
    procedimento_id: 'PROC03',
    paciente_id: 'PAC07',
    paciente_tipo: 'PARTICULAR',
    status_repasse: 'ESTORNADO',
    data_repasse: '2026-09-26T17:00:00Z',
  },
  {
    _id: 'SR08',
    data_atendimento: '2026-09-27T10:30:00Z',
    profissional_id: 'PROF01   ',
    atendente_id: 'U03',
    procedimento_id: 'PROC07',
    paciente_id: 'PAC08',
    paciente_tipo: 'PARTICULAR',
    status_repasse: 'PAGO',
    data_repasse: '2026-09-30T17:00:00Z',
  },
  {
    _id: 'SR09',
    data_atendimento: '2026-09-28T14:30:00Z',
    profissional_id: 'PROF09',
    atendente_id: 'U04',
    procedimento_id: 'PROC05',
    paciente_id: 'PAC09',
    paciente_tipo: 'CONVENIO',
    status_repasse: 'PENDENTE',
    data_repasse: 'null',
  },
  {
    _id: 'SR10',
    data_atendimento: '2026-09-29T16:30:00Z',
    profissional_id: 'PROF08',
    atendente_id: 'U03',
    procedimento_id: 'PROC09',
    paciente_id: 'PAC10',
    paciente_tipo: 'PARTICULAR',
    status_repasse: 'PENDENTE',
    data_repasse: 'null',
  },
];

export const paymentsData = [
  {
    servico_id: 'SR01',
    forma: 'Dinheiro',
    valor_bruto: 130,
    taxa_desconto: 0,
    status_pagamento_paciente: 'PAGO',
    valor_pago: 130,
    data_pagamento: '2026-09-20T10:05:00Z',
  },
  {
    servico_id: 'SR02',
    forma: 'Cartão Crédito',
    valor_bruto: 850,
    taxa_desconto: 0,
    status_pagamento_paciente: 'PAGO',
    valor_pago: 850,
    data_pagamento: '2026-09-21T11:10:00Z',
  },
  {
    servico_id: 'SR03',
    forma: 'Convênio',
    valor_bruto: 150,
    taxa_desconto: 10,
    status_pagamento_paciente: 'PAGO',
    valor_pago: 140,
    data_pagamento: '2026-09-22T09:40:00Z',
  },
  {
    servico_id: 'SR04',
    forma: 'Pix',
    valor_bruto: 180,
    taxa_desconto: 0,
    status_pagamento_paciente: 'PAGO',
    valor_pago: 180,
    data_pagamento: '2026-09-23T14:10:00Z',
  },
  {
    servico_id: 'SR05',
    forma: 'Boleto',
    valor_bruto: 2200,
    taxa_desconto: 0,
    status_pagamento_paciente: 'PENDENTE',
    valor_pago: 0,
    data_pagamento: 'null',
  },
  {
    servico_id: 'SR06',
    forma: 'Cartão Crédito',
    valor_bruto: 300,
    taxa_desconto: 0,
    status_pagamento_paciente: 'PAGO',
    valor_pago: 300,
    data_pagamento: '2026-09-25T16:15:00Z',
  },
  {
    servico_id: 'SR07',
    forma: 'Dinheiro',
    valor_bruto: 220,
    taxa_desconto: 0,
    status_pagamento_paciente: 'PAGO',
    valor_pago: 220,
    data_pagamento: '2026-09-26T08:45:00Z',
  },
  {
    servico_id: 'SR08',
    forma: 'Pix',
    valor_bruto: 130,
    taxa_desconto: 0,
    status_pagamento_paciente: 'PAGO',
    valor_pago: 130,
    data_pagamento: '2026-09-27T10:40:00Z',
  },
  {
    servico_id: 'SR09',
    forma: 'Convênio',
    valor_bruto: 900,
    taxa_desconto: 50,
    status_pagamento_paciente: 'PAGO',
    valor_pago: 850,
    data_pagamento: '2026-09-28T14:40:00Z',
  },
  {
    servico_id: 'SR10',
    forma: 'Cartão Crédito',
    valor_bruto: 1600,
    taxa_desconto: 0,
    status_pagamento_paciente: 'PENDENTE',
    valor_pago: 0,
    data_pagamento: 'null',
  },
];

export const appliedRulesData = [
  { servico_id: 'SR01', usou_insumos_clinica: false, porcentagem_profissional: 50 },
  { servico_id: 'SR02', usou_insumos_clinica: false, porcentagem_profissional: 45 },
  { servico_id: 'SR03', usou_insumos_clinica: true, porcentagem_profissional: 30 },
  { servico_id: 'SR04', usou_insumos_clinica: false, porcentagem_profissional: 40 },
  { servico_id: 'SR05', usou_insumos_clinica: true, porcentagem_profissional: 25 },
  { servico_id: 'SR06', usou_insumos_clinica: false, porcentagem_profissional: 40 },
  { servico_id: 'SR07', usou_insumos_clinica: false, porcentagem_profissional: 50 },
  { servico_id: 'SR08', usou_insumos_clinica: false, porcentagem_profissional: 50 },
  { servico_id: 'SR09', usou_insumos_clinica: true, porcentagem_profissional: 35 },
  { servico_id: 'SR10', usou_insumos_clinica: false, porcentagem_profissional: 40 },
];

export const computedFinancialsData = [
  { servico_id: 'SR01', valor_profissional: 65, valor_clinica: 65 },
  { servico_id: 'SR02', valor_profissional: 382.5, valor_clinica: 467.5 },
  { servico_id: 'SR03', valor_profissional: 42, valor_clinica: 98 },
  { servico_id: 'SR04', valor_profissional: 72, valor_clinica: 108 },
  { servico_id: 'SR05', valor_profissional: 550, valor_clinica: 1650 },
  { servico_id: 'SR06', valor_profissional: 120, valor_clinica: 180 },
  { servico_id: 'SR07', valor_profissional: 110, valor_clinica: 110 },
  { servico_id: 'SR08', valor_profissional: 65, valor_clinica: 65 },
  { servico_id: 'SR09', valor_profissional: 297.5, valor_clinica: 552.5 },
  { servico_id: 'SR10', valor_profissional: 640, valor_clinica: 960 },
];

export const reversalData = [
  {
    servico_id: 'SR07',
    estornado_por_id: 'U03',
    motivo: 'Preço cobrado sem desconto de fidelidade do paciente.',
    data_hora: '2026-09-27T09:15:00Z',
  },
];

export async function seedAppointments(prisma: PrismaClient): Promise<void> {
  const usuarios = new Map(
    usersData.map((row) => [cleanCode(row._id), objectIdFromCode('usuario', row._id)]),
  );
  const profissionais = new Map(
    professionalsData.map((row) => [
      cleanCode(row._id),
      objectIdFromCode('profissional', row._id),
    ]),
  );
  const procedimentos = new Map(
    proceduresData.map((row) => [
      cleanCode(row._id),
      objectIdFromCode('procedimento', row._id),
    ]),
  );
  const pacientes = new Map(
    patientsData.map((row) => [
      cleanCode(row._id),
      objectIdFromCode('paciente', row._id),
    ]),
  );

  const pacienteRows = new Map(patientsData.map((row) => [cleanCode(row._id), row]));
  const procedimentoRows = new Map(
    proceduresData.map((row) => [cleanCode(row._id), row]),
  );
  const pagamentos = new Map(
    paymentsData.map((row) => [cleanCode(row.servico_id), row]),
  );
  const regras = new Map(
    appliedRulesData.map((row) => [cleanCode(row.servico_id), row]),
  );
  const financeiros = new Map(
    computedFinancialsData.map((row) => [cleanCode(row.servico_id), row]),
  );
  const estornos = new Map(
    reversalData.map((row) => [cleanCode(row.servico_id), row]),
  );

  for (const row of appointmentsData) {
    const code = cleanCode(row._id);
    const id = objectIdFromCode('servico', code);
    const profissionalId = required(
      profissionais,
      row.profissional_id,
      'Profissional do serviço',
    );
    const atendenteId = required(usuarios, row.atendente_id, 'Atendente do serviço');
    const procedimentoId = required(
      procedimentos,
      row.procedimento_id,
      'Procedimento do serviço',
    );
    const pacienteId = required(pacientes, row.paciente_id, 'Paciente do serviço');

    const paciente = required(pacienteRows, row.paciente_id, 'Dados do paciente');
    const procedimento = required(
      procedimentoRows,
      row.procedimento_id,
      'Dados do procedimento',
    );
    const pagamentoRow = required(pagamentos, code, 'Pagamento');
    const regraRow = required(regras, code, 'Regra aplicada');
    const financeiroRow = required(financeiros, code, 'Financeiro calculado');
    const estornoRow = estornos.get(code);

    const pacienteSnapshot = {
      nome: paciente.nome,
      cpf: paciente.cpf,
      tipo: parseTipoPaciente(row.paciente_tipo),
    };
    const procedimentoSnapshot = {
      procedimentoId,
      nome: procedimento.nome,
    };
    const pagamento = {
      forma: parseFormaPagamento(pagamentoRow.forma),
      valorBruto: pagamentoRow.valor_bruto,
      taxaDesconto: pagamentoRow.taxa_desconto,
      status: parseStatusPagamento(pagamentoRow.status_pagamento_paciente),
      valorPago: pagamentoRow.valor_pago,
      dataPagamento: nullableDate(pagamentoRow.data_pagamento),
      parcelas: [],
    };
    const regraAplicada = {
      usouInsumosClinica: regraRow.usou_insumos_clinica,
      porcentagemProfissional: regraRow.porcentagem_profissional,
    };
    const financeiroCalculado = {
      valorProfissional: financeiroRow.valor_profissional,
      valorClinica: financeiroRow.valor_clinica,
    };
    const repasseEstorno = estornoRow
      ? {
          motivo: estornoRow.motivo,
          estornadoPorId: required(
            usuarios,
            estornoRow.estornado_por_id,
            'Usuário responsável pelo estorno',
          ),
          dataHora: new Date(estornoRow.data_hora),
        }
      : null;

    const scalarData = {
      dataAtendimento: new Date(row.data_atendimento),
      profissionalId,
      procedimentoId,
      atendenteId,
      pacienteId,
      statusRepasse: parseStatusRepasse(row.status_repasse),
      dataRepasse: nullableDate(row.data_repasse),
      criadoEm: new Date(row.data_atendimento),
    };

    const _up = await prisma.servicoRealizado.upsert({
      where: { id },
      update: {
        ...scalarData,
        pacienteSnapshot: { set: pacienteSnapshot },
        procedimentoSnapshot: { set: procedimentoSnapshot },
        pagamento: { set: pagamento },
        regraAplicada: { set: regraAplicada },
        financeiroCalculado: { set: financeiroCalculado },
        repasseEstorno: repasseEstorno ? { set: repasseEstorno } : { unset: true },
      },
      create: {
        id,
        ...scalarData,
        pacienteSnapshot,
        procedimentoSnapshot,
        pagamento,
        regraAplicada,
        financeiroCalculado,
        repasseEstorno,
      },
    });
    console.log(`[seed:appointments] {cod:"${code}", id:"${id}", dataAtend:"${row.data_atendimento}", prof:"${row.profissional_id}", atend:"${row.atendente_id}", proc:"${row.procedimento_id}", pac:"${row.paciente_id}", tipo:"${row.paciente_tipo}", statusRep:"${row.status_repasse}", valorBruto:${pagamentoRow.valor_bruto}, forma:"${pagamentoRow.forma}"}`);
  }
  console.log(`[seed:appointments] ${appointmentsData.length} serviços processados.`);
}

if (import.meta.main) {
  const prisma = new PrismaClient();

  try {
    await seedAppointments(prisma);
  } catch (error) {
    console.error('[seed:appointments] Erro ao executar o seed:', error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
