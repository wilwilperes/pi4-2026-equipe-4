import 'dotenv/config';
import {
  PrismaClient,
  FormaPagamento,
  StatusPagamento,
  StatusRepasse,
  TipoPaciente,
  Funcao,
} from '@prisma/client';
import { createInterface } from 'readline';

function ask(rl: ReturnType<typeof createInterface>, question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, (answer) => resolve(answer.trim())));
}

async function main(): Promise<void> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  try {
    const args = process.argv.slice(2);
    let email = args[0] ?? '';
    let nome = args[1] ?? '';

    if (!email) {
      email = await ask(rl, 'Email do dentista: ');
    }

    if (!email || !email.includes('@')) {
      console.error('Erro: informe um e-mail válido.');
      process.exitCode = 1;
      return;
    }

    if (!nome) {
      nome = await ask(rl, 'Nome do dentista (ex: Dr. Carlos Silva): ');
    }

    if (!nome) {
      nome = `Dr. ${email.split('@')[0]}`;
    }

    const prisma = new PrismaClient();

    try {
      let procedures = await prisma.procedimento.findMany({ where: { ativo: true } });

      if (procedures.length === 0) {
        const defaultProcedures = [
          { nome: 'Limpeza e Profilaxia', descricao: 'Limpeza dental completa', valorBase: 150 },
          { nome: 'Restauração em Resina', descricao: 'Restauração estética', valorBase: 250 },
          { nome: 'Tratamento Endodôntico', descricao: 'Tratamento de canal', valorBase: 600 },
          { nome: 'Extração Simples', descricao: 'Cirurgia de extração', valorBase: 200 },
        ];

        for (const dp of defaultProcedures) {
          const created = await prisma.procedimento.create({
            data: {
              nome: dp.nome,
              descricao: dp.descricao,
              valorBase: dp.valorBase,
              ativo: true,
            },
          });
          procedures.push(created);
        }
      }

      let patient = await prisma.paciente.findFirst({ where: { anonimizado: false } });

      if (!patient) {
        patient = await prisma.paciente.create({
          data: {
            nome: 'Paciente Modelo de Teste',
            cpf: '12345678901',
            anonimizado: false,
            criadoEm: new Date(),
          },
        });
      }

      let user = await prisma.usuario.findFirst({ where: { ativo: true } });

      if (!user) {
        user = await prisma.usuario.create({
          data: {
            nome: 'Administrador do Sistema',
            email: 'admin.sistema@integrare.com.br',
            senhaHash: '$2b$10$wT0o3q6LhW8tq3zR0p2kseN6Nq2b.1rM7cE8fG9hI0jK1lM2nO3p.',
            salt: '$2b$10$wT0o3q6LhW8tq3zR0p2kse',
            funcoes: [Funcao.ADMIN],
            ativo: true,
            criadoEm: new Date(),
          },
        });
      }

      let professional = await prisma.profissional.findUnique({ where: { email } });

      const contratos = procedures.map((p) => ({
        procedimentoId: p.id,
        porcentagemPadrao: 60,
        porcentagemComInsumoClinica: 50,
      }));

      if (!professional) {
        const croNumber = Math.floor(10000 + Math.random() * 90000);
        professional = await prisma.profissional.create({
          data: {
            nome,
            email,
            cro: `CRO-SP ${croNumber}`,
            especialidade: ['Clínica Geral', 'Ortodontia'],
            fotoUrl: '/uploads/defaults/destista_homem_01.jpg',
            ativo: true,
            anonimizado: false,
            criadoEm: new Date(),
            dadosBancarios: {
              banco: 'Banco do Brasil',
              agencia: '1234',
              conta: '56789-0',
              pix: email,
            },
            contratos,
          },
        });
        console.log(`\nDentista cadastrado com sucesso:`);
        console.log(`  ID:    ${professional.id}`);
        console.log(`  Nome:  ${professional.nome}`);
        console.log(`  Email: ${professional.email}`);
        console.log(`  CRO:   ${professional.cro}`);
      } else {
        console.log(`\nDentista existente encontrado:`);
        console.log(`  ID:    ${professional.id}`);
        console.log(`  Nome:  ${professional.nome}`);
        console.log(`  Email: ${professional.email}`);
        console.log(`  CRO:   ${professional.cro}`);

        if (professional.contratos.length === 0) {
          await prisma.profissional.update({
            where: { id: professional.id },
            data: { contratos: { set: contratos } },
          });
        }
      }

      const now = new Date();
      const prevMonthYear = now.getUTCMonth() === 0 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
      const prevMonth = now.getUTCMonth() === 0 ? 11 : now.getUTCMonth() - 1;

      const servicesToCreate = [
        {
          dataAtendimento: new Date(Date.UTC(2026, 8, 10, 9, 0, 0)),
          procedimentoIndex: 0,
          valorBruto: 300,
          taxaDesconto: 0,
          forma: FormaPagamento.PIX,
          usouInsumos: false,
          porcentagem: 60,
          statusRepasse: StatusRepasse.PAGO,
          dataRepasse: new Date(Date.UTC(2026, 8, 30, 17, 0, 0)),
          isEstornado: false,
        },
        {
          dataAtendimento: new Date(Date.UTC(2026, 8, 14, 11, 30, 0)),
          procedimentoIndex: 1,
          valorBruto: 500,
          taxaDesconto: 20,
          forma: FormaPagamento.CARTAO_CREDITO,
          usouInsumos: false,
          porcentagem: 60,
          statusRepasse: StatusRepasse.PAGO,
          dataRepasse: new Date(Date.UTC(2026, 8, 30, 17, 0, 0)),
          isEstornado: false,
        },
        {
          dataAtendimento: new Date(Date.UTC(2026, 8, 18, 14, 0, 0)),
          procedimentoIndex: 2,
          valorBruto: 600,
          taxaDesconto: 0,
          forma: FormaPagamento.PIX,
          usouInsumos: true,
          porcentagem: 50,
          statusRepasse: StatusRepasse.PENDENTE,
          dataRepasse: null,
          isEstornado: false,
        },
        {
          dataAtendimento: new Date(Date.UTC(2026, 8, 22, 16, 0, 0)),
          procedimentoIndex: 0,
          valorBruto: 200,
          taxaDesconto: 0,
          forma: FormaPagamento.DINHEIRO,
          usouInsumos: false,
          porcentagem: 60,
          statusRepasse: StatusRepasse.PENDENTE,
          dataRepasse: null,
          isEstornado: false,
        },
        {
          dataAtendimento: new Date(Date.UTC(2026, 8, 25, 10, 0, 0)),
          procedimentoIndex: 3,
          valorBruto: 400,
          taxaDesconto: 0,
          forma: FormaPagamento.CARTAO_DEBITO,
          usouInsumos: false,
          porcentagem: 60,
          statusRepasse: StatusRepasse.ESTORNADO,
          dataRepasse: new Date(Date.UTC(2026, 8, 25, 17, 0, 0)),
          isEstornado: true,
        },
        {
          dataAtendimento: new Date(Date.UTC(prevMonthYear, prevMonth, 5, 10, 0, 0)),
          procedimentoIndex: 0,
          valorBruto: 350,
          taxaDesconto: 0,
          forma: FormaPagamento.PIX,
          usouInsumos: false,
          porcentagem: 60,
          statusRepasse: StatusRepasse.PAGO,
          dataRepasse: new Date(Date.UTC(prevMonthYear, prevMonth, 28, 17, 0, 0)),
          isEstornado: false,
        },
        {
          dataAtendimento: new Date(Date.UTC(prevMonthYear, prevMonth, 12, 14, 0, 0)),
          procedimentoIndex: 1,
          valorBruto: 450,
          taxaDesconto: 0,
          forma: FormaPagamento.CARTAO_CREDITO,
          usouInsumos: false,
          porcentagem: 60,
          statusRepasse: StatusRepasse.PENDENTE,
          dataRepasse: null,
          isEstornado: false,
        },
        {
          dataAtendimento: new Date(Date.UTC(prevMonthYear, prevMonth, 20, 16, 30, 0)),
          procedimentoIndex: 2,
          valorBruto: 650,
          taxaDesconto: 0,
          forma: FormaPagamento.PIX,
          usouInsumos: true,
          porcentagem: 50,
          statusRepasse: StatusRepasse.PENDENTE,
          dataRepasse: null,
          isEstornado: false,
        },
        {
          dataAtendimento: new Date(Date.UTC(prevMonthYear, prevMonth, 24, 11, 0, 0)),
          procedimentoIndex: 3,
          valorBruto: 300,
          taxaDesconto: 0,
          forma: FormaPagamento.DINHEIRO,
          usouInsumos: false,
          porcentagem: 60,
          statusRepasse: StatusRepasse.ESTORNADO,
          dataRepasse: new Date(Date.UTC(prevMonthYear, prevMonth, 24, 17, 0, 0)),
          isEstornado: true,
        },
        {
          dataAtendimento: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 2, 9, 30, 0)),
          procedimentoIndex: 0,
          valorBruto: 250,
          taxaDesconto: 0,
          forma: FormaPagamento.PIX,
          usouInsumos: false,
          porcentagem: 60,
          statusRepasse: StatusRepasse.PENDENTE,
          dataRepasse: null,
          isEstornado: false,
        },
        {
          dataAtendimento: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 3, 15, 0, 0)),
          procedimentoIndex: 1,
          valorBruto: 400,
          taxaDesconto: 0,
          forma: FormaPagamento.CARTAO_CREDITO,
          usouInsumos: false,
          porcentagem: 60,
          statusRepasse: StatusRepasse.PAGO,
          dataRepasse: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 3, 18, 0, 0)),
          isEstornado: false,
        },
      ];

      let createdCount = 0;

      for (const item of servicesToCreate) {
        const proc = procedures[item.procedimentoIndex % procedures.length];
        const valorLiquido = item.valorBruto - item.taxaDesconto;
        const valorProfissional = Number(((valorLiquido * item.porcentagem) / 100).toFixed(2));
        const valorClinica = Number((valorLiquido - valorProfissional).toFixed(2));

        const pacienteSnapshot = {
          nome: patient.nome,
          cpf: patient.cpf,
          tipo: TipoPaciente.PARTICULAR,
        };

        const procedimentoSnapshot = {
          procedimentoId: proc.id,
          nome: proc.nome,
        };

        const pagamento = {
          forma: item.forma,
          valorBruto: item.valorBruto,
          taxaDesconto: item.taxaDesconto,
          status: StatusPagamento.PAGO,
          valorPago: item.valorBruto,
          dataPagamento: item.dataAtendimento,
          parcelas: [],
        };

        const regraAplicada = {
          usouInsumosClinica: item.usouInsumos,
          porcentagemProfissional: item.porcentagem,
        };

        const financeiroCalculado = {
          valorProfissional,
          valorClinica,
        };

        const repasseEstorno = item.isEstornado
          ? {
              motivo: 'Estorno operacional para readequação de repasse',
              estornadoPorId: user.id,
              dataHora: item.dataRepasse ?? item.dataAtendimento,
            }
          : null;

        await prisma.servicoRealizado.create({
          data: {
            dataAtendimento: item.dataAtendimento,
            profissionalId: professional.id,
            procedimentoId: proc.id,
            atendenteId: user.id,
            pacienteId: patient.id,
            pacienteSnapshot,
            procedimentoSnapshot,
            pagamento,
            regraAplicada,
            financeiroCalculado,
            statusRepasse: item.statusRepasse,
            dataRepasse: item.dataRepasse,
            repasseEstorno,
            criadoEm: item.dataAtendimento,
            cancelado: false,
          },
        });

        createdCount++;
      }

      console.log(`\nServiços criados: ${createdCount}`);
      console.log(`\nDistribuição dos atendimentos criados:`);
      console.log(`  - Setembro/2026: 5 atendimentos (2 Pagos, 2 Pendentes, 1 Estornado)`);
      console.log(`  - Mês anterior (${String(prevMonth + 1).padStart(2, '0')}/${prevMonthYear}): 4 atendimentos (1 Pago, 2 Pendentes, 1 Estornado)`);
      console.log(`  - Mês atual: 2 atendimentos (1 Pendente, 1 Pago)`);
      console.log(`\nPronto para testes manuais dos relatórios:`);
      console.log(`  - Envio Manual (RF010): POST /relatorios/send-dentist-reports`);
      console.log(`    Body: { "inicio": "01/09/2026", "fim": "30/09/2026", "profissionalId": "${professional.id}" }`);
      console.log(`  - Envio Automático (RF010): processado via BullMQ para o mês anterior.`);
    } finally {
      await prisma.$disconnect();
    }
  } finally {
    rl.close();
  }
}

await main().catch((err) => {
  console.error('Erro inesperado:', err);
  process.exitCode = 1;
});
