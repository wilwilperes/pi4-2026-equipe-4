import 'dotenv/config';
import { execSync } from 'node:child_process';
import {
  BadRequestException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppointmentRepository } from '../src/appointments/repositories/appointment.repository.js';
import { AppointmentService } from '../src/appointments/services/appointment.service.js';
import type { CreateAppointmentDto } from '../src/appointments/DTOs/create-appointment.dto.js';
import { PatientRepository } from '../src/patients/repositories/patient.repository.js';
import { PrismaService } from '../src/prisma/services/prisma.service.js';
import { ProcedureRepository } from '../src/procedures/repositories/procedure.repository.js';
import { ProfessionalRepository } from '../src/professionals/repositories/professional.repository.js';

/**
 * A integridade das referências (profissional, procedimento, paciente) NÃO é
 * garantida pelo MongoDB; é garantida pelo AppointmentService. Estes testes
 * provam que o service rejeita referências inválidas SEM gravar nada no banco.
 *
 * Banco real separado (<db>_test). Pré-requisito: `docker compose up -d db db-init`.
 * Execução: npx vitest run --config ./vitest.config.e2e.ts test/appointment-integrity
 */
const testUrl = (): string => {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error('DATABASE_URL não definida.');
  return base.replace(/\/([^/?]+)(\?|$)/, '/$1_test$2');
};

const ID_INEXISTENTE = '000000000000000000000001';

const prisma = new PrismaService({ datasourceUrl: testUrl() });
const service = new AppointmentService(
  new AppointmentRepository(prisma),
  new ProfessionalRepository(prisma),
  new ProcedureRepository(prisma),
  new PatientRepository(prisma),
);

const dto = (
  sobrescrever: Partial<CreateAppointmentDto> = {},
): CreateAppointmentDto => ({
  dataAtendimento: '10/11/2026',
  pacienteTipo: 'PARTICULAR',
  formaPagamento: 'PIX',
  valorBruto: 200,
  taxaDesconto: 10,
  insumosClinica: true,
  ...sobrescrever,
});

const limparBanco = async () => {
  await prisma.servicoRealizado.deleteMany();
  await prisma.paciente.deleteMany();
  await prisma.procedimento.deleteMany();
  await prisma.profissional.deleteMany();
  await prisma.usuario.deleteMany();
};

interface CenarioOpcoes {
  profissionalAtivo?: boolean;
  procedimentoAtivo?: boolean;
  comContrato?: boolean;
}

const criarCenario = async (opcoes: CenarioOpcoes = {}) => {
  const {
    profissionalAtivo = true,
    procedimentoAtivo = true,
    comContrato = true,
  } = opcoes;
  const atendente = await prisma.usuario.create({
    data: {
      nome: 'Atendente',
      email: 'atendente@teste.com',
      senhaHash: 'hash',
      salt: 'salt',
      funcoes: ['ATENDENTE'],
      criadoEm: new Date(),
    },
  });
  const procedimento = await prisma.procedimento.create({
    data: {
      nome: 'Eletrocardiograma',
      descricao: 'ECG',
      valorBase: 150,
      ativo: procedimentoAtivo,
    },
  });
  const profissional = await prisma.profissional.create({
    data: {
      nome: 'Dr. Teste',
      email: 'dentista@teste.com',
      cro: '12345-CE',
      especialidade: ['Clínica geral'],
      ativo: profissionalAtivo,
      criadoEm: new Date(),
      contratos: comContrato
        ? [
            {
              procedimentoId: procedimento.id,
              porcentagemPadrao: 60,
              porcentagemComInsumoClinica: 50,
            },
          ]
        : [],
    },
  });
  const paciente = await prisma.paciente.create({
    data: { nome: 'Carlos Pereira', cpf: '11122233344', criadoEm: new Date() },
  });
  return { atendente, procedimento, profissional, paciente };
};

describe('AppointmentService: integridade das referências', () => {
  beforeAll(async () => {
    execSync('npx prisma db push --skip-generate', {
      env: { ...process.env, DATABASE_URL: testUrl() },
      stdio: 'pipe',
    });
    await prisma.$connect();
  }, 60_000);

  beforeEach(async () => {
    await limparBanco();
  });

  afterAll(async () => {
    await limparBanco();
    await prisma.$disconnect();
  });

  it('registra o serviço quando todas as referências existem', async () => {
    const c = await criarCenario();
    const resultado = await service.create(dto(), c.atendente.id, {
      profissionalId: c.profissional.id,
      procedimentoId: c.procedimento.id,
      pacienteId: c.paciente.id,
    });

    expect(resultado.status).toBe(201);
    expect(resultado.data).toMatchObject({
      statusRepasse: 'PENDENTE',
      valorLiquido: 180,
      percentualAplicado: 50,
      valorProfissional: 90,
      valorClinica: 90,
    });
    expect(await prisma.servicoRealizado.count()).toBe(1);
  });

  it('rejeita profissional inexistente (404) sem gravar nada', async () => {
    const c = await criarCenario();
    await expect(
      service.create(dto(), c.atendente.id, {
        profissionalId: ID_INEXISTENTE,
        procedimentoId: c.procedimento.id,
        pacienteId: c.paciente.id,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(await prisma.servicoRealizado.count()).toBe(0);
  });

  it('rejeita procedimento inexistente (404) sem gravar nada', async () => {
    const c = await criarCenario();
    await expect(
      service.create(dto(), c.atendente.id, {
        profissionalId: c.profissional.id,
        procedimentoId: ID_INEXISTENTE,
        pacienteId: c.paciente.id,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(await prisma.servicoRealizado.count()).toBe(0);
  });

  it('rejeita paciente inexistente (404) sem gravar nada', async () => {
    const c = await criarCenario();
    await expect(
      service.create(dto(), c.atendente.id, {
        profissionalId: c.profissional.id,
        procedimentoId: c.procedimento.id,
        pacienteId: ID_INEXISTENTE,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(await prisma.servicoRealizado.count()).toBe(0);
  });

  it('rejeita profissional inativo (422) sem gravar nada', async () => {
    const c = await criarCenario({ profissionalAtivo: false });
    await expect(
      service.create(dto(), c.atendente.id, {
        profissionalId: c.profissional.id,
        procedimentoId: c.procedimento.id,
        pacienteId: c.paciente.id,
      }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(await prisma.servicoRealizado.count()).toBe(0);
  });

  it('rejeita procedimento inativo (422) sem gravar nada', async () => {
    const c = await criarCenario({ procedimentoAtivo: false });
    await expect(
      service.create(dto(), c.atendente.id, {
        profissionalId: c.profissional.id,
        procedimentoId: c.procedimento.id,
        pacienteId: c.paciente.id,
      }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(await prisma.servicoRealizado.count()).toBe(0);
  });

  it('rejeita profissional sem regra de repasse para o procedimento (422)', async () => {
    const c = await criarCenario({ comContrato: false });
    await expect(
      service.create(dto(), c.atendente.id, {
        profissionalId: c.profissional.id,
        procedimentoId: c.procedimento.id,
        pacienteId: c.paciente.id,
      }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(await prisma.servicoRealizado.count()).toBe(0);
  });

  it('rejeita data de atendimento inexistente (400) sem gravar nada', async () => {
    const c = await criarCenario();
    await expect(
      service.create(dto({ dataAtendimento: '31/02/2026' }), c.atendente.id, {
        profissionalId: c.profissional.id,
        procedimentoId: c.procedimento.id,
        pacienteId: c.paciente.id,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(await prisma.servicoRealizado.count()).toBe(0);
  });
});
