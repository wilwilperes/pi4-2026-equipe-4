import 'dotenv/config';
import { execSync } from 'node:child_process';
import { Prisma, PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

/**
 * Testes de integridade do banco (chaves, unicidade e constraints do schema).
 * Rodam contra um MongoDB REAL, em um banco separado (<db>_test), para nunca
 * tocar nos dados de desenvolvimento.
 *
 * Pré-requisito: `docker compose up -d db db-init redis`
 * Execução: npx vitest run --config ./vitest.config.e2e.ts test/database-integrity
 */
const testUrl = (): string => {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error('DATABASE_URL não definida.');
  return base.replace(/\/([^/?]+)(\?|$)/, '/$1_test$2');
};

const prisma = new PrismaClient({ datasourceUrl: testUrl() });

const ID_INEXISTENTE = '000000000000000000000001';
const agora = () => new Date();

const limparBanco = async () => {
  await prisma.logAuditoria.deleteMany();
  await prisma.solicitacaoLgpd.deleteMany();
  await prisma.servicoRealizado.deleteMany();
  await prisma.paciente.deleteMany();
  await prisma.procedimento.deleteMany();
  await prisma.profissional.deleteMany();
  await prisma.usuario.deleteMany();
};

const criarUsuario = (email = 'atendente@teste.com') =>
  prisma.usuario.create({
    data: {
      nome: 'Atendente Teste',
      email,
      senhaHash: 'hash',
      salt: 'salt',
      funcoes: ['ATENDENTE'],
      criadoEm: agora(),
    },
  });

const criarProfissional = (email = 'dentista@teste.com') =>
  prisma.profissional.create({
    data: {
      nome: 'Dr. Teste',
      email,
      cro: '12345-CE',
      especialidade: ['Clínica geral'],
      criadoEm: agora(),
    },
  });

const criarProcedimento = () =>
  prisma.procedimento.create({
    data: { nome: 'Limpeza', descricao: 'Profilaxia', valorBase: 150 },
  });

const criarPaciente = () =>
  prisma.paciente.create({
    data: { nome: 'Paciente Teste', cpf: '11122233344', criadoEm: agora() },
  });

type RefsServico = {
  profissionalId: string;
  procedimentoId: string;
  pacienteId: string;
  atendenteId?: string;
};

const dadosServico = (
  refs: RefsServico,
): Prisma.ServicoRealizadoUncheckedCreateInput => ({
  dataAtendimento: new Date(Date.UTC(2026, 10, 10)),
  profissionalId: refs.profissionalId,
  procedimentoId: refs.procedimentoId,
  pacienteId: refs.pacienteId,
  atendenteId: refs.atendenteId,
  pacienteSnapshot: {
    nome: 'Paciente Teste',
    cpf: '11122233344',
    tipo: 'PARTICULAR',
  },
  procedimentoSnapshot: {
    procedimentoId: refs.procedimentoId,
    nome: 'Limpeza',
  },
  pagamento: {
    forma: 'PIX',
    valorBruto: 200,
    taxaDesconto: 10,
    status: 'PAGO',
    parcelas: [],
  },
  regraAplicada: { usouInsumosClinica: true, porcentagemProfissional: 50 },
  financeiroCalculado: { valorProfissional: 90, valorClinica: 90 },
  statusRepasse: 'PENDENTE',
  criadoEm: agora(),
});

const criarCenario = async () => {
  const atendente = await criarUsuario();
  const profissional = await criarProfissional();
  const procedimento = await criarProcedimento();
  const paciente = await criarPaciente();
  const servico = await prisma.servicoRealizado.create({
    data: dadosServico({
      profissionalId: profissional.id,
      procedimentoId: procedimento.id,
      pacienteId: paciente.id,
      atendenteId: atendente.id,
    }),
  });
  return { atendente, profissional, procedimento, paciente, servico };
};

const codigoPrisma = async (promessa: Promise<unknown>): Promise<string> => {
  try {
    await promessa;
  } catch (erro) {
    if (erro instanceof Prisma.PrismaClientKnownRequestError) return erro.code;
    return 'VALIDATION';
  }
  return 'OK';
};

const solicitacao = (
  dados: Partial<Prisma.SolicitacaoLgpdUncheckedCreateInput> & {
    tipoTitular: Prisma.SolicitacaoLgpdUncheckedCreateInput['tipoTitular'];
  },
): Prisma.SolicitacaoLgpdUncheckedCreateInput => ({
  tipo: 'EXPORTACAO',
  status: 'PENDENTE',
  criadoEm: agora(),
  ...dados,
});

describe('Integridade do banco de dados', () => {
  beforeAll(async () => {
    // Cria coleções e índices (ex.: e-mail único) no banco de teste.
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

  describe('unicidade', () => {
    it('rejeita e-mail duplicado em Usuario', async () => {
      await criarUsuario('duplicado@teste.com');
      expect(await codigoPrisma(criarUsuario('duplicado@teste.com'))).toBe(
        'P2002',
      );
    });

    it('rejeita e-mail duplicado em Profissional', async () => {
      await criarProfissional('dup@teste.com');
      expect(await codigoPrisma(criarProfissional('dup@teste.com'))).toBe(
        'P2002',
      );
    });
  });

  describe('chaves estrangeiras (onDelete: Restrict)', () => {
    it('impede apagar Profissional com serviço vinculado', async () => {
      const { profissional } = await criarCenario();
      expect(
        await codigoPrisma(
          prisma.profissional.delete({ where: { id: profissional.id } }),
        ),
      ).not.toBe('OK');
      expect(await prisma.profissional.count()).toBe(1);
    });

    it('impede apagar Procedimento com serviço vinculado', async () => {
      const { procedimento } = await criarCenario();
      expect(
        await codigoPrisma(
          prisma.procedimento.delete({ where: { id: procedimento.id } }),
        ),
      ).not.toBe('OK');
      expect(await prisma.procedimento.count()).toBe(1);
    });

    it('impede apagar Paciente com serviço vinculado', async () => {
      const { paciente } = await criarCenario();
      expect(
        await codigoPrisma(
          prisma.paciente.delete({ where: { id: paciente.id } }),
        ),
      ).not.toBe('OK');
      expect(await prisma.paciente.count()).toBe(1);
    });

    it('impede apagar Usuario com log de auditoria vinculado', async () => {
      const usuario = await criarUsuario();
      await prisma.logAuditoria.create({
        data: { usuarioId: usuario.id, acao: 'LOGIN', criadoEm: agora() },
      });
      expect(
        await codigoPrisma(
          prisma.usuario.delete({ where: { id: usuario.id } }),
        ),
      ).not.toBe('OK');
      expect(await prisma.usuario.count()).toBe(1);
    });

    it('permite apagar o Profissional depois de remover o serviço', async () => {
      const { profissional, servico } = await criarCenario();
      await prisma.servicoRealizado.delete({ where: { id: servico.id } });
      await prisma.profissional.delete({ where: { id: profissional.id } });
      expect(await prisma.profissional.count()).toBe(0);
    });
  });

  describe('referências', () => {
    // LIMITAÇÃO CONHECIDA: o MongoDB não tem chave estrangeira nativa e o Prisma
    // não valida a existência do id ao criar com FK escalar. A integridade na
    // criação é garantida na camada de serviço (ex.: AppointmentService busca
    // profissional/procedimento/paciente antes de gravar). `it.fails` passa
    // enquanto o banco aceitar a referência quebrada e acusa se isso mudar.
    it.fails(
      'rejeita serviço apontando para Profissional inexistente',
      async () => {
        const procedimento = await criarProcedimento();
        const paciente = await criarPaciente();
        const codigo = await codigoPrisma(
          prisma.servicoRealizado.create({
            data: dadosServico({
              profissionalId: ID_INEXISTENTE,
              procedimentoId: procedimento.id,
              pacienteId: paciente.id,
            }),
          }),
        );
        expect(codigo).not.toBe('OK');
      },
    );

    // LIMITAÇÃO CONHECIDA: o MongoDB não tem chave estrangeira nativa e o Prisma
    // não valida a existência do id ao criar com FK escalar. A integridade na
    // criação é garantida na camada de serviço (ex.: AppointmentService busca
    // profissional/procedimento/paciente antes de gravar). `it.fails` passa
    // enquanto o banco aceitar a referência quebrada e acusa se isso mudar.
    it.fails(
      'rejeita serviço apontando para Procedimento inexistente',
      async () => {
        const profissional = await criarProfissional();
        const paciente = await criarPaciente();
        const codigo = await codigoPrisma(
          prisma.servicoRealizado.create({
            data: dadosServico({
              profissionalId: profissional.id,
              procedimentoId: ID_INEXISTENTE,
              pacienteId: paciente.id,
            }),
          }),
        );
        expect(codigo).not.toBe('OK');
      },
    );

    it('rejeita ObjectId malformado em chave estrangeira', async () => {
      const procedimento = await criarProcedimento();
      const paciente = await criarPaciente();
      const codigo = await codigoPrisma(
        prisma.servicoRealizado.create({
          data: dadosServico({
            profissionalId: 'nao-e-um-objectid',
            procedimentoId: procedimento.id,
            pacienteId: paciente.id,
          }),
        }),
      );
      expect(codigo).not.toBe('OK');
    });

    it('aceita serviço sem atendente (chave opcional)', async () => {
      const profissional = await criarProfissional();
      const procedimento = await criarProcedimento();
      const paciente = await criarPaciente();
      const servico = await prisma.servicoRealizado.create({
        data: dadosServico({
          profissionalId: profissional.id,
          procedimentoId: procedimento.id,
          pacienteId: paciente.id,
        }),
      });
      expect(servico.atendenteId).toBeNull();
    });
  });

  describe('campos obrigatórios, enums e valores padrão', () => {
    it('rejeita Usuario sem campo obrigatório (senhaHash)', async () => {
      const dadosInvalidos = {
        nome: 'Sem Hash',
        email: 'semhash@teste.com',
        salt: 'salt',
        funcoes: ['ATENDENTE'],
        criadoEm: agora(),
      } as unknown as Prisma.UsuarioCreateInput;
      expect(
        await codigoPrisma(prisma.usuario.create({ data: dadosInvalidos })),
      ).not.toBe('OK');
    });

    it('rejeita valor fora do enum em statusRepasse', async () => {
      const profissional = await criarProfissional();
      const procedimento = await criarProcedimento();
      const paciente = await criarPaciente();
      const dados = {
        ...dadosServico({
          profissionalId: profissional.id,
          procedimentoId: procedimento.id,
          pacienteId: paciente.id,
        }),
        statusRepasse: 'INEXISTENTE',
      } as unknown as Prisma.ServicoRealizadoUncheckedCreateInput;
      expect(
        await codigoPrisma(prisma.servicoRealizado.create({ data: dados })),
      ).not.toBe('OK');
    });

    it('rejeita serviço sem o objeto embutido de pagamento', async () => {
      const profissional = await criarProfissional();
      const procedimento = await criarProcedimento();
      const paciente = await criarPaciente();
      const { pagamento: _removido, ...semPagamento } = dadosServico({
        profissionalId: profissional.id,
        procedimentoId: procedimento.id,
        pacienteId: paciente.id,
      });
      expect(
        await codigoPrisma(
          prisma.servicoRealizado.create({
            data: semPagamento as unknown as Prisma.ServicoRealizadoUncheckedCreateInput,
          }),
        ),
      ).not.toBe('OK');
    });

    it('aplica valores padrão (ativo=true, anonimizado=false)', async () => {
      const usuario = await criarUsuario();
      expect(usuario.ativo).toBe(true);
      expect(usuario.anonimizado).toBe(false);
      const procedimento = await criarProcedimento();
      expect(procedimento.ativo).toBe(true);
    });
  });

  describe('demais relações: criação com referência inexistente', () => {
    // LIMITAÇÃO CONHECIDA (mesma de R08/R09): o Prisma não emula chave
    // estrangeira na criação no MongoDB. `it.fails` passa enquanto o banco
    // aceitar a referência quebrada e acusa se esse comportamento mudar.
    const criarBase = async () => {
      const profissional = await criarProfissional();
      const procedimento = await criarProcedimento();
      const paciente = await criarPaciente();
      return { profissional, procedimento, paciente };
    };

    it.fails(
      'rejeita serviço apontando para Paciente inexistente',
      async () => {
        const b = await criarBase();
        const codigo = await codigoPrisma(
          prisma.servicoRealizado.create({
            data: dadosServico({
              profissionalId: b.profissional.id,
              procedimentoId: b.procedimento.id,
              pacienteId: ID_INEXISTENTE,
            }),
          }),
        );
        expect(codigo).not.toBe('OK');
      },
    );

    it.fails(
      'rejeita serviço apontando para Atendente inexistente',
      async () => {
        const b = await criarBase();
        const codigo = await codigoPrisma(
          prisma.servicoRealizado.create({
            data: dadosServico({
              profissionalId: b.profissional.id,
              procedimentoId: b.procedimento.id,
              pacienteId: b.paciente.id,
              atendenteId: ID_INEXISTENTE,
            }),
          }),
        );
        expect(codigo).not.toBe('OK');
      },
    );

    it.fails(
      'rejeita log de auditoria apontando para Usuario inexistente',
      async () => {
        const codigo = await codigoPrisma(
          prisma.logAuditoria.create({
            data: {
              usuarioId: ID_INEXISTENTE,
              acao: 'LOGIN',
              criadoEm: agora(),
            },
          }),
        );
        expect(codigo).not.toBe('OK');
      },
    );

    it.fails(
      'rejeita solicitação LGPD apontando para Usuario inexistente',
      async () => {
        const codigo = await codigoPrisma(
          prisma.solicitacaoLgpd.create({
            data: solicitacao({
              tipoTitular: 'USUARIO',
              usuarioId: ID_INEXISTENTE,
            }),
          }),
        );
        expect(codigo).not.toBe('OK');
      },
    );

    it.fails(
      'rejeita solicitação LGPD apontando para Profissional inexistente',
      async () => {
        const codigo = await codigoPrisma(
          prisma.solicitacaoLgpd.create({
            data: solicitacao({
              tipoTitular: 'PROFISSIONAL',
              profissionalId: ID_INEXISTENTE,
            }),
          }),
        );
        expect(codigo).not.toBe('OK');
      },
    );

    it.fails(
      'rejeita solicitação LGPD apontando para Paciente inexistente',
      async () => {
        const codigo = await codigoPrisma(
          prisma.solicitacaoLgpd.create({
            data: solicitacao({
              tipoTitular: 'PACIENTE',
              pacienteId: ID_INEXISTENTE,
            }),
          }),
        );
        expect(codigo).not.toBe('OK');
      },
    );
  });

  describe('relações opcionais: exclusão sem deixar referência órfã', () => {
    // Essas relações não têm onDelete explícito. O teste não presume um
    // comportamento: aceita bloquear a exclusão ou anular/remover o vínculo,
    // mas reprova se sobrar uma referência apontando para registro apagado.
    // O comportamento observado é impresso no console.

    it('Usuario que é atendente de um serviço', async () => {
      const c = await criarCenario();
      const codigo = await codigoPrisma(
        prisma.usuario.delete({ where: { id: c.atendente.id } }),
      );
      const usuario = await prisma.usuario.findUnique({
        where: { id: c.atendente.id },
      });
      const servico = await prisma.servicoRealizado.findUnique({
        where: { id: c.servico.id },
      });
      console.log(
        `[R30] excluir Usuario atendente: resultado=${codigo}; usuário existe=${usuario !== null}; atendenteId do serviço=${servico?.atendenteId ?? 'vazio'}`,
      );
      expect(usuario !== null || servico?.atendenteId == null).toBe(true);
    });

    it('Usuario com solicitação LGPD vinculada', async () => {
      const usuario = await criarUsuario();
      const sol = await prisma.solicitacaoLgpd.create({
        data: solicitacao({ tipoTitular: 'USUARIO', usuarioId: usuario.id }),
      });
      const codigo = await codigoPrisma(
        prisma.usuario.delete({ where: { id: usuario.id } }),
      );
      const existe = await prisma.usuario.findUnique({
        where: { id: usuario.id },
      });
      const depois = await prisma.solicitacaoLgpd.findUnique({
        where: { id: sol.id },
      });
      console.log(
        `[R31] excluir Usuario com solicitação: resultado=${codigo}; usuário existe=${existe !== null}; solicitação existe=${depois !== null}; usuarioId=${depois?.usuarioId ?? 'vazio'}`,
      );
      expect(
        existe !== null || depois === null || depois.usuarioId == null,
      ).toBe(true);
    });

    it('Profissional com solicitação LGPD vinculada', async () => {
      const profissional = await criarProfissional();
      const sol = await prisma.solicitacaoLgpd.create({
        data: solicitacao({
          tipoTitular: 'PROFISSIONAL',
          profissionalId: profissional.id,
        }),
      });
      const codigo = await codigoPrisma(
        prisma.profissional.delete({ where: { id: profissional.id } }),
      );
      const existe = await prisma.profissional.findUnique({
        where: { id: profissional.id },
      });
      const depois = await prisma.solicitacaoLgpd.findUnique({
        where: { id: sol.id },
      });
      console.log(
        `[R32] excluir Profissional com solicitação: resultado=${codigo}; profissional existe=${existe !== null}; solicitação existe=${depois !== null}; profissionalId=${depois?.profissionalId ?? 'vazio'}`,
      );
      expect(
        existe !== null || depois === null || depois.profissionalId == null,
      ).toBe(true);
    });

    it('Paciente com solicitação LGPD vinculada', async () => {
      const paciente = await criarPaciente();
      const sol = await prisma.solicitacaoLgpd.create({
        data: solicitacao({ tipoTitular: 'PACIENTE', pacienteId: paciente.id }),
      });
      const codigo = await codigoPrisma(
        prisma.paciente.delete({ where: { id: paciente.id } }),
      );
      const existe = await prisma.paciente.findUnique({
        where: { id: paciente.id },
      });
      const depois = await prisma.solicitacaoLgpd.findUnique({
        where: { id: sol.id },
      });
      console.log(
        `[R33] excluir Paciente com solicitação: resultado=${codigo}; paciente existe=${existe !== null}; solicitação existe=${depois !== null}; pacienteId=${depois?.pacienteId ?? 'vazio'}`,
      );
      expect(
        existe !== null || depois === null || depois.pacienteId == null,
      ).toBe(true);
    });
  });
});
