import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertaErro, LinhasCarregando, LinhaVazia } from '../components/EstadosTela';
import { AlertIcon, UserIcon } from '../components/icons';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import {
  listarServicos,
  listarRepassesPendentes,
  type RepassePendenteItem,
  type ServicoAtendimento,
} from '../services/servicos';

function formatMoney(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function dataParaISO(data: string): string {
  if (data.includes('/')) {
    const [dia, mes, ano] = data.split('/');
    return `${ano}-${mes}-${dia}`;
  }

  return data.split('T')[0];
}

function formatDate(data: string): string {
  const [ano, mes, dia] = dataParaISO(data).split('-');
  return `${dia}/${mes}/${ano}`;
}

function DocumentoIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M17 8h27a6 6 0 0 1 6 6v36H23a6 6 0 0 1-6-6Z" fill="#bfe3fd" />
      <path d="M44 8a6 6 0 0 1 6 6v4h-8v-6a4 4 0 0 1 2-4Z" fill="#2f86eb" />
      <path d="M9 46h33a6 6 0 0 0 6 6H15a6 6 0 0 1-6-6Z" fill="#7cc2f8" />
      <path d="M24 20h18M24 27h18M24 34h18M24 41h11" stroke="#2f86eb" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function CalculadoraIcon() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect x="13" y="6" width="38" height="52" rx="6" fill="#2f86eb" />
      <rect x="18" y="12" width="28" height="11" rx="2" fill="#dff1ff" />
      <path d="M36 17.5h2M40 17.5h2" stroke="#2f86eb" strokeWidth="2" strokeLinecap="round" />
      {[0, 1, 2, 3].map((linha) =>
        [0, 1, 2, 3].map((coluna) => (
          <rect
            key={`${linha}-${coluna}`}
            x={18 + coluna * 7.4}
            y={28 + linha * 7}
            width="5"
            height="4.6"
            rx="1"
            fill={linha === 3 && coluna === 3 ? '#0b3f8f' : '#bfe3fd'}
          />
        )),
      )}
    </svg>
  );
}

export default function Dashboard() {
  const { user } = useAuth();

  const [servicos, setServicos] = useState<ServicoAtendimento[]>([]);
  const [repasses, setRepasses] = useState<RepassePendenteItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [tentativa, setTentativa] = useState(0);

  const ehAdmin = user?.funcoes.includes('ADMIN') ?? false;
  const ehAtendente = user?.funcoes.includes('ATENDENTE') ?? false;

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      setCarregando(true);
      setErro('');

      try {
        const resultados = await Promise.all([
          ehAdmin ? listarServicos() : Promise.resolve(null),
          ehAdmin || ehAtendente
            ? listarRepassesPendentes()
            : Promise.resolve(null),
        ]);

        if (!ativo) return;

        setServicos(resultados[0]?.servicos ?? []);
        setRepasses(resultados[1]?.repasses ?? []);
      } catch (error) {
        if (!ativo) return;

        setErro(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar os dados do painel.',
        );
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregarDados();

    return () => {
      ativo = false;
    };
  }, [ehAdmin, ehAtendente, tentativa]);

  const tentarNovamente = () => setTentativa((n) => n + 1);

  const hoje = new Date();
  const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  const mesLabel = `${mesAtual.slice(5)}/${mesAtual.slice(0, 4)}`;

  const servicosValidos = servicos.filter((s) => !s.cancelado);

  const doMes = servicosValidos.filter(
    (s) => dataParaISO(s.dataAtendimento).startsWith(mesAtual),
  );

  const movimentacaoMensal = doMes.reduce(
    (acc, s) => acc + s.valorBruto,
    0,
  );

  const repassesMensal = doMes.reduce(
    (acc, s) => acc + s.valorProfissional,
    0,
  );

  const valoresAReceber = servicosValidos
    .filter((s) => s.statusPagamento !== 'PAGO')
    .reduce((acc, s) => acc + Math.max(s.valorLiquido - (s.valorPago ?? 0), 0), 0);

  const pendentes = repasses.filter((repasse) => repasse.status === 'PENDENTE');

  const totalPendente = pendentes.reduce(
    (acc, repasse) => acc + repasse.valorProfissional,
    0,
  );

  const porProfissional = new Map<
    string,
    { nome: string; qtd: number; ultimoProc: string; ultimaData: string }
  >();

  servicosValidos.forEach((s) => {
    const data = dataParaISO(s.dataAtendimento);
    const atual = porProfissional.get(s.professional.id);

    if (!atual) {
      porProfissional.set(s.professional.id, {
        nome: s.professional.nome,
        qtd: 1,
        ultimoProc: s.procedure.nome,
        ultimaData: data,
      });
      return;
    }

    atual.qtd += 1;

    if (data > atual.ultimaData) {
      atual.ultimoProc = s.procedure.nome;
      atual.ultimaData = data;
    }
  });

  const desempenho = [...porProfissional.values()].sort(
    (a, b) => b.ultimaData.localeCompare(a.ultimaData),
  );

  const contagem = (texto: string) => (carregando ? 'Carregando…' : erro ? 'Dados indisponíveis' : texto);

  const stats = [
    {
      titulo: 'Movimentação Mensal',
      desc: ehAdmin
        ? contagem(`${doMes.length} serviço(s) registrados em ${mesLabel}`)
        : 'Disponível somente para administradores',
      valor: ehAdmin ? movimentacaoMensal : null,
    },
    {
      titulo: 'Repasses Mensais',
      desc: ehAdmin
        ? 'Valor destinado aos colaboradores'
        : 'Disponível somente para administradores',
      valor: ehAdmin ? repassesMensal : null,
    },
    {
      titulo: 'Valores a receber',
      desc: ehAdmin ? 'Valor a receber de pacientes' : 'Disponível somente para administradores',
      valor: ehAdmin ? valoresAReceber : null,
    },
    {
      titulo: 'Repasses pendentes',
      desc: ehAdmin || ehAtendente
        ? contagem(`${pendentes.length} serviço(s) a pagar`)
        : 'Sem permissão para consultar',
      valor: ehAdmin || ehAtendente ? totalPendente : null,
    },
  ];

  return (
    <Layout title="Painel financeiro" subtitle="Visão geral de todos os atendimentos registrados">
      {erro && (
        <AlertaErro mensagem={erro} onTentarNovamente={tentarNovamente} />
      )}

      <section className="dash-stats" aria-label="Indicadores" aria-busy={carregando}>
        {stats.map((s) => (
          <article key={s.titulo} className="dash-stat">
            <h2 className="dash-stat-title">{s.titulo}</h2>
            <p className="dash-stat-desc">{s.desc}</p>
            <p className="dash-stat-value">
              {carregando && s.valor !== null ? (
                <span className="skeleton-bar value" aria-hidden="true" />
              ) : erro || s.valor === null ? (
                'Indisponível'
              ) : (
                formatMoney(s.valor)
              )}
            </p>
          </article>
        ))}
      </section>

      <section className="dash-actions" aria-label="Atalhos">
        <article className="dash-action">
          <span className="dash-action-icon">
            <DocumentoIcon />
          </span>
          <div className="dash-action-body">
            <h2 className="dash-action-title">Histórico de procedimentos</h2>
            <Link to="/historico-servicos" className="dash-btn">
              Visualizar
            </Link>
          </div>
        </article>

        <article className="dash-action featured">
          <span className="dash-action-icon">
            <CalculadoraIcon />
          </span>
          <div className="dash-action-body">
            <h2 className="dash-action-title">Calcular repasse do procedimento</h2>
            <Link to="/registrar-servico" className="dash-btn">
              Registrar
            </Link>
          </div>
        </article>
      </section>

      <section className="dash-table-card" aria-labelledby="desempenho-title">
        <header className="dash-table-head">
          <h2 id="desempenho-title" className="dash-table-title">
            Desempenho por profissional
          </h2>
          <p className="dash-table-desc">
            Visualização dos atendimentos e procedimentos realizados pelos profissionais.
          </p>
        </header>

        <div className="dash-table-wrap">
          <table className="dash-table" aria-busy={carregando && ehAdmin}>
            <thead>
              <tr>
                <th>Dentista responsável</th>
                <th className="num">Atendimentos</th>
                <th className="center">Último procedimento realizado</th>
                <th className="center">Data do último procedimento</th>
              </tr>
            </thead>
            <tbody>
              {!carregando && !erro && desempenho.map((p) => (
                <tr key={p.nome}>
                  <td>{p.nome}</td>
                  <td className="num">{p.qtd}</td>
                  <td className="center">{p.ultimoProc}</td>
                  <td className="center">{formatDate(p.ultimaData)}</td>
                </tr>
              ))}
              {ehAdmin && carregando && <LinhasCarregando colunas={4} linhas={3} />}

              {ehAdmin && !carregando && erro && (
                <LinhaVazia
                  colunas={4}
                  icone={<AlertIcon />}
                  titulo="Atendimentos indisponíveis"
                  descricao="Os dados não puderam ser carregados. Use a opção Tentar novamente no aviso do topo da página."
                />
              )}

              {ehAdmin && !carregando && !erro && desempenho.length === 0 && (
                <LinhaVazia
                  colunas={4}
                  icone={<UserIcon />}
                  titulo="Nenhum atendimento registrado"
                  descricao="O desempenho dos profissionais aparece aqui assim que o primeiro serviço for registrado."
                />
              )}

              {!ehAdmin && (
                <LinhaVazia
                  colunas={4}
                  icone={<UserIcon />}
                  titulo="Disponível somente para administradores"
                  descricao="O desempenho por profissional é exibido apenas para usuários com perfil de administrador."
                />
              )}
            </tbody>
          </table>
        </div>
      </section>
    </Layout>
  );
}
