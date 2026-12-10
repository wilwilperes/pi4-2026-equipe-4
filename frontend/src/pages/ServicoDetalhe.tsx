import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import AlterarStatusServicoDialog from '../components/AlterarStatusServicoDialog';
import RegistrarPagamentoDialog from '../components/RegistrarPagamentoDialog';
import IconButton from '../components/IconButton';
import { ChevronLeftIcon, PencilIcon } from '../components/icons';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../services/api';
import {
  acoesDisponiveis,
  buscarServico,
  formatarMoeda,
  ROTULO_FORMA_PAGAMENTO,
  ROTULO_STATUS_PAGAMENTO,
  ROTULO_STATUS_REPASSE,
  ROTULO_TIPO_PACIENTE,
  type ServicoAtendimento,
} from '../services/servicos';

function servicoDoEstado(estado: unknown, id: string): ServicoAtendimento | null {
  const servico = (estado as { servico?: ServicoAtendimento } | null)?.servico;
  return servico?.id === id ? servico : null;
}

function repasseDoEstado(estado: unknown): string | undefined {
  return (estado as { repasseId?: string } | null)?.repasseId;
}

function paginaDeOrigem(
  caminho: string,
  pacienteId?: string,
  dentistaId?: string,
): { rota: string; rotulo: string } {
  if (dentistaId) return { rota: `/dentistas/${dentistaId}`, rotulo: 'Voltar para o dentista' };
  if (pacienteId) return { rota: `/pacientes/${pacienteId}`, rotulo: 'Voltar para o paciente' };
  if (caminho.startsWith('/registrar-servico')) return { rota: '/registrar-servico', rotulo: 'Registrar outro serviço' };
  if (caminho.startsWith('/relatorio-periodo')) return { rota: '/relatorio-periodo', rotulo: 'Voltar para o relatório' };
  if (caminho.startsWith('/historico-servicos')) return { rota: '/historico-servicos', rotulo: 'Voltar para o histórico' };
  return { rota: '/repasses-pendentes', rotulo: 'Voltar para repasses' };
}

export default function ServicoDetalhe() {
  const { id = '', pacienteId, dentistaId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.funcoes.includes('ADMIN') ?? false;
  const podeRegistrarPagamento =
    isAdmin || (user?.funcoes.includes('ATENDENTE') ?? false);

  const [servico, setServico] = useState<ServicoAtendimento | null>(() => servicoDoEstado(location.state, id));
  const repasseId = repasseDoEstado(location.state);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [alterandoStatus, setAlterandoStatus] = useState(false);
  const [registrandoPagamento, setRegistrandoPagamento] = useState(false);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        const encontrado = await buscarServico(id);
        if (ativo) setServico(encontrado);
      } catch (e) {
        if (!ativo) return;
        if (e instanceof ApiError && (e.status === 404 || e.status === 400)) {
          setServico(null);
          setErro('Serviço não encontrado.');
        } else {
          setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar o serviço.');
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    void carregar();

    return () => {
      ativo = false;
    };
  }, [id]);

  const origem = paginaDeOrigem(location.pathname, pacienteId, dentistaId);

  function voltar() {
    if (location.key !== 'default') navigate(-1);
    else navigate(origem.rota);
  }

  const status = servico?.cancelado ? 'cancelado' : servico?.statusRepasse.toLowerCase();
  const rotuloStatus = servico?.cancelado ? 'Cancelado' : servico ? ROTULO_STATUS_REPASSE[servico.statusRepasse] : '';
  const podeAlterarStatus = isAdmin && servico !== null && acoesDisponiveis(servico).length > 0;
  const saldoDevedor = servico ? Math.max(servico.valorLiquido - servico.valorPago, 0) : 0;

  const campos: { rotulo: string; valor: string; largo?: boolean }[] = servico
    ? [
        { rotulo: 'Dentista responsável', valor: servico.professional.nome, largo: true },
        { rotulo: 'Paciente', valor: servico.pacienteNome },
        { rotulo: 'CPF', valor: servico.pacienteCpf },
        { rotulo: 'Tipo de paciente', valor: ROTULO_TIPO_PACIENTE[servico.pacienteTipo] ?? servico.pacienteTipo },
        { rotulo: 'Procedimento', valor: servico.procedure.nome, largo: true },
        { rotulo: 'Valor bruto', valor: formatarMoeda(servico.valorBruto) },
        { rotulo: 'Desconto', valor: formatarMoeda(servico.valorBruto - servico.valorLiquido) },
        { rotulo: 'Taxa', valor: `${servico.taxaDesconto.toLocaleString('pt-BR')}%` },
        { rotulo: 'Data', valor: servico.dataAtendimento },
        {
          rotulo: 'Forma de pagamento',
          valor: ROTULO_FORMA_PAGAMENTO[servico.formaPagamento] ?? servico.formaPagamento,
        },
      ]
    : [];

  return (
    <Layout title="Detalhes do serviço" subtitle="Atendimento realizado e repasse ao dentista responsável">
      <div className="servico-detalhe">
        <div className="servico-detalhe-toolbar">
          <div className="servico-detalhe-status">
            {servico && <span className={`servico-status-pill ${status}`}>Status: {rotuloStatus}</span>}
            {podeAlterarStatus && (
              <button type="button" className="servico-alterar-status" onClick={() => setAlterandoStatus(true)}>
                Alterar Status
              </button>
            )}
          </div>

          <div className="icon-group">
            <IconButton label="Voltar" size="lg" onClick={voltar}>
              <ChevronLeftIcon />
            </IconButton>
            {isAdmin && (
              <IconButton label="Editar serviço" size="lg" indisponivel="Aguardando rota de edição de serviço no backend">
                <PencilIcon />
              </IconButton>
            )}
          </div>
        </div>

        {erro && (
          <div className="proc-alert" role="alert">
            <span>{erro}</span>
            <Link to={origem.rota} className="proc-link-btn">
              {origem.rotulo}
            </Link>
          </div>
        )}

        {!servico && carregando && (
          <div className="proc-card" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="proc-field">
                <span className="skeleton-bar short" />
                <span className="skeleton-bar tall" />
              </div>
            ))}
          </div>
        )}

        {servico && (
          <>
            <div className="servico-detalhe-toolbar">
              <span className={`report-status ${servico.statusPagamento.toLowerCase()}`}>
                Pagamento do paciente: {ROTULO_STATUS_PAGAMENTO[servico.statusPagamento]}
              </span>
              {podeRegistrarPagamento && !servico.cancelado && saldoDevedor > 0 && (
                <button
                  type="button"
                  className="servico-registrar-pagamento"
                  onClick={() => setRegistrandoPagamento(true)}
                >
                  Registrar pagamento
                </button>
              )}
            </div>
            <div className="servico-detalhe-valores">
              <div className="servico-valor-card">
                <span>Valor do procedimento com desconto</span>
                <strong>{formatarMoeda(servico.valorLiquido)}</strong>
              </div>
              <div className="servico-valor-card">
                <span>Valor a ser repassado para o dentista responsável</span>
                <strong>{formatarMoeda(servico.valorProfissional)}</strong>
              </div>
              <div className="servico-valor-card">
                <span>Valor destinado a clínica</span>
                <strong>{formatarMoeda(servico.valorClinica)}</strong>
              </div>
              <div className="servico-valor-card">
                <span>Valor pago pelo paciente</span>
                <strong>{formatarMoeda(servico.valorPago)}</strong>
              </div>
              <div className="servico-valor-card">
                <span>Saldo devedor do paciente</span>
                <strong>{formatarMoeda(saldoDevedor)}</strong>
              </div>
            </div>

            <section className="servico-detalhe-info" aria-labelledby="servico-info-titulo">
              <h2 id="servico-info-titulo">Informações do procedimento</h2>
              <dl>
                {campos.map((campo) => (
                  <div key={campo.rotulo} className={campo.largo ? 'largo' : undefined}>
                    <dt>{campo.rotulo}</dt>
                    <dd>{campo.valor}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {alterandoStatus && (
              <AlterarStatusServicoDialog
                servico={servico}
                repasseId={repasseId}
                aberto
                onFechar={() => setAlterandoStatus(false)}
                onConcluido={(atualizado, mensagem) => {
                  toast.sucesso(mensagem);
                  if (repasseId) {
                    navigate('/repasses-pendentes', { replace: true });
                    return;
                  }
                  setServico(atualizado);
                  setAlterandoStatus(false);
                }}
              />
            )}
            {registrandoPagamento && (
              <RegistrarPagamentoDialog
                servico={servico}
                aberto
                onFechar={() => setRegistrandoPagamento(false)}
                onConcluido={(atualizado) => {
                  setServico(atualizado);
                  setRegistrandoPagamento(false);
                  toast.sucesso('Pagamento do paciente registrado com sucesso.');
                }}
              />
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
