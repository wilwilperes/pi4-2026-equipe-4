import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import { LinhaErro, LinhasCarregando, LinhaVazia } from '../../components/EstadosTela';
import IconButton from '../../components/IconButton';
import { ChevronLeftIcon, PencilIcon, ToothIcon, TrashIcon } from '../../components/icons';
import Layout from '../../components/Layout';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro } from '../../services/comum';
import {
  buscarPaciente,
  editarPaciente,
  enviarFotoPaciente,
  excluirPaciente,
  listarAtendimentosPaciente,
  removerFotoPaciente,
} from '../../services/pacientes';
import {
  formatarMoeda as moeda,
  ROTULO_FORMA_PAGAMENTO as FORMAS_PAGAMENTO,
  ROTULO_STATUS_PAGAMENTO,
  ROTULO_STATUS_REPASSE as STATUS_REPASSE,
  type ServicoAtendimento,
} from '../../services/servicos';
import type { DadosPaciente, Paciente } from '../../types';
import PacienteForm from './PacienteForm';

export default function PacienteDetalhe() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [paciente, setPaciente] = useState<Paciente | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  const [atendimentos, setAtendimentos] = useState<ServicoAtendimento[]>([]);
  const [carregandoAtendimentos, setCarregandoAtendimentos] = useState(true);
  const [erroAtendimentos, setErroAtendimentos] = useState<string | null>(null);
  const [tentativaAtendimentos, setTentativaAtendimentos] = useState(0);

  const editando = params.get('editar') === '1';

  function setEditando(ligar: boolean) {
    setParams(ligar ? { editar: '1' } : {}, { replace: true });
  }

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro(null);
      try {
        const encontrado = await buscarPaciente(id);
        if (ativo) setPaciente(encontrado);
      } catch (e) {
        if (!ativo) return;
        if (e instanceof ApiError && (e.status === 404 || e.status === 400)) {
          setErro('Paciente não encontrado.');
        } else {
          setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar o paciente.');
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

  useEffect(() => {
    let ativo = true;

    async function carregarAtendimentos() {
      setCarregandoAtendimentos(true);
      setErroAtendimentos(null);
      try {
        const resultado = await listarAtendimentosPaciente(id);
        if (ativo) setAtendimentos(resultado.servicos.filter((s) => !s.cancelado));
      } catch (e) {
        if (ativo) {
          setErroAtendimentos(e instanceof ApiError ? e.message : 'Não foi possível carregar os atendimentos.');
        }
      } finally {
        if (ativo) setCarregandoAtendimentos(false);
      }
    }

    void carregarAtendimentos();

    return () => {
      ativo = false;
    };
  }, [id, tentativaAtendimentos]);

  function abrirAtendimento(servico: ServicoAtendimento) {
    navigate(`/pacientes/${id}/atendimentos/${servico.id}`, { state: { servico } });
  }

  async function salvar(dados: DadosPaciente, arquivo: File | null, removerFoto: boolean) {
    if (!paciente) return;
    setSalvando(true);
    try {
      const resposta = await editarPaciente(paciente.id, dados);
      let atualizado = resposta?.id ? resposta : { ...paciente, ...dados };
      setPaciente(atualizado);
      if (arquivo) atualizado = await enviarFotoPaciente(paciente.id, arquivo);
      else if (removerFoto && paciente.fotoUrl) atualizado = await removerFotoPaciente(paciente.id);
      setPaciente(atualizado);
      setEditando(false);
      toast.sucesso('Paciente atualizado com sucesso.');
    } catch (e) {
      toast.erro(mensagemErro(e, 'salvar as alterações'));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!paciente) return;
    setExcluindo(true);
    try {
      await excluirPaciente(paciente.id);
      toast.sucesso(`Paciente “${paciente.nome}” excluído com sucesso.`);
      navigate('/pacientes');
    } catch (e) {
      toast.erro(mensagemErro(e, 'excluir o paciente'));
      setExcluindo(false);
      setConfirmarExclusao(false);
    }
  }

  return (
    <Layout
      title="Pacientes"
      subtitle={editando ? 'Edite os dados do paciente' : 'Dados do paciente e atendimentos realizados na clínica'}
    >
      <div className="proc-form-page patient-detail-page">
        <div className="proc-form-head">
          <div>
            <h2 className="proc-form-title">{paciente?.nome ?? 'Paciente'}</h2>
          </div>
          <div className="icon-group">
            <IconButton label="Voltar para pacientes" size="lg" onClick={() => navigate('/pacientes')}>
              <ChevronLeftIcon />
            </IconButton>
            {paciente && (
              <>
                <IconButton
                  label={editando ? 'Cancelar edição' : 'Editar paciente'}
                  size="lg"
                  ativo={editando}
                  onClick={() => setEditando(!editando)}
                >
                  <PencilIcon />
                </IconButton>
                <IconButton label="Excluir paciente" size="lg" variante="perigo" onClick={() => setConfirmarExclusao(true)}>
                  <TrashIcon />
                </IconButton>
              </>
            )}
          </div>
        </div>

        {editando && paciente && (
          <p className="proc-edit-hint" role="status">
            Modo de edição — altere os campos e clique em <b>Salvar alterações</b>.
          </p>
        )}

        {erro && (
          <div className="proc-alert" role="alert">
            <span>{erro}</span>
            <Link to="/pacientes" className="proc-link-btn">
              Voltar para a lista
            </Link>
          </div>
        )}

        {carregando && (
          <div className="proc-card" aria-busy="true">
            {[0, 1].map((i) => (
              <div key={i} className="proc-field">
                <span className="skeleton-bar short" />
                <span className="skeleton-bar tall" />
              </div>
            ))}
          </div>
        )}

        {paciente && (
          <PacienteForm
            key={`${paciente.id}-${editando ? 'editar' : 'ver'}-${paciente.nome}-${paciente.cpf}`}
            inicial={paciente}
            somenteLeitura={!editando}
            enviando={salvando}
            submitLabel="Salvar alterações"
            onSubmit={salvar}
            onCancelar={() => setEditando(false)}
            autoFocus={editando}
          />
        )}

        {!erro && (
          <section className="patient-history" aria-labelledby="paciente-atendimentos-titulo">
            <h3 id="paciente-atendimentos-titulo" className="patient-history-title">
              Atendimentos do paciente
            </h3>

            <div className="report-table-wrap">
              <table className="report-table" aria-busy={carregandoAtendimentos}>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Dentista</th>
                    <th>Procedimento</th>
                    <th>Pagamento</th>
                    <th>Valor</th>
                    <th>Status do pagamento</th>
                    <th>Saldo devedor</th>
                    <th>Repasse</th>
                  </tr>
                </thead>
                <tbody>
                  {carregandoAtendimentos && <LinhasCarregando colunas={8} linhas={3} />}

                  {!carregandoAtendimentos && !erroAtendimentos && atendimentos.map((s) => (
                    <tr
                      key={s.id}
                      className="clickable-row"
                      tabIndex={0}
                      onClick={() => abrirAtendimento(s)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          abrirAtendimento(s);
                        }
                      }}
                      aria-label={`Abrir atendimento de ${s.dataAtendimento} (${s.procedure.nome}) com ${s.professional.nome}`}
                    >
                      <td>{s.dataAtendimento}</td>
                      <td title={s.professional.nome}>{s.professional.nome}</td>
                      <td title={s.procedure.nome}>{s.procedure.nome}</td>
                      <td>{FORMAS_PAGAMENTO[s.formaPagamento] ?? s.formaPagamento}</td>
                      <td>{moeda(s.valorBruto)}</td>
                      <td>
                        <span className={`report-status ${s.statusPagamento.toLowerCase()}`}>
                          {ROTULO_STATUS_PAGAMENTO[s.statusPagamento]}
                        </span>
                      </td>
                      <td>{moeda(Math.max(s.valorLiquido - s.valorPago, 0))}</td>
                      <td>
                        <span className={`report-status ${s.statusRepasse.toLowerCase()}`}>
                          {STATUS_REPASSE[s.statusRepasse]}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {!carregandoAtendimentos && !erroAtendimentos && atendimentos.length === 0 && (
                    <LinhaVazia
                      colunas={8}
                      icone={<ToothIcon />}
                      titulo="Nenhum atendimento registrado"
                      descricao="Os serviços registrados para este paciente aparecerão aqui."
                    />
                  )}

                  {!carregandoAtendimentos && erroAtendimentos && (
                    <LinhaErro
                      colunas={8}
                      titulo="Não foi possível carregar os atendimentos"
                      mensagem={erroAtendimentos}
                      onTentarNovamente={() => setTentativaAtendimentos((n) => n + 1)}
                    />
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <ConfirmDialog
        aberto={confirmarExclusao}
        titulo="Excluir paciente?"
        confirmarLabel="Sim, excluir"
        processando={excluindo}
        onConfirmar={excluir}
        onCancelar={() => setConfirmarExclusao(false)}
      >
        <p>
          Os dados pessoais de <b>{paciente?.nome}</b> serão anonimizados, conforme a LGPD, e o paciente deixará de
          aparecer na lista.
        </p>
        <p>Os atendimentos já registrados continuam no histórico, sem identificar o paciente.</p>
      </ConfirmDialog>
    </Layout>
  );
}
