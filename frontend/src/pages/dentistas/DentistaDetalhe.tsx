import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import { ChevronLeftIcon, PencilIcon, PowerIcon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro } from '../../services/comum';
import {
  AVISO_DENTISTAS_LOCAL,
  desativarDentista,
  buscarDentista,
  editarDentista,
} from '../../services/dentistas';
import { listarProcedimentos } from '../../services/procedimentos';
import type { DadosDentista, Procedimento, Profissional } from '../../types';
import DentistaForm from './DentistaForm';

export default function DentistaDetalhe() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.funcoes.includes('ADMIN') ?? false;
  const [dentista, setDentista] = useState<Profissional | null>(null);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmarDesativar, setConfirmarDesativar] = useState(false);
  const [desativando, setDesativando] = useState(false);

  const editando = isAdmin && params.get('editar') === '1';
  function setEditando(ativo: boolean) {
    setParams(ativo ? { editar: '1' } : {}, { replace: true });
  }

  useEffect(() => {
    Promise.all([buscarDentista(id), listarProcedimentos()])
      .then(([profissional, listaProcedimentos]) => {
        setDentista(profissional);
        setProcedimentos(listaProcedimentos);
      })
      .catch((errorBusca) => {
        setErro(
          errorBusca instanceof ApiError
            ? errorBusca.message
            : 'Não foi possível carregar os dados do dentista.',
        );
      })
      .finally(() => setCarregando(false));
  }, [id]);

  async function salvar(dados: DadosDentista) {
    if (!dentista) return;
    setSalvando(true);
    setErro(null);
    try {
      const atualizado = await editarDentista(dentista.id, dados);
      setDentista(atualizado);
      setEditando(false);
      toast.sucesso('Dentista atualizado neste navegador.');
    } catch (error) {
      setErro(mensagemErro(error, 'salvar as alterações'));
    } finally {
      setSalvando(false);
    }
  }

  async function desativar() {
    if (!dentista) return;
    setDesativando(true);
    try {
      const atualizado = await desativarDentista(dentista.id);
      setDentista(atualizado);
      toast.sucesso(`Dentista “${dentista.nome}” desativado neste navegador.`);
    } catch (error) {
      toast.erro(mensagemErro(error, 'desativar o dentista'));
    } finally {
      setDesativando(false);
      setConfirmarDesativar(false);
    }
  }

  const procedimentosVinculados = dentista
    ? dentista.procedimentoIds
        .map((procedimentoId) => procedimentos.find((item) => item.id === procedimentoId))
        .filter((item): item is Procedimento => Boolean(item))
    : [];

  return (
    <Layout
      title="Cirurgiões Dentistas"
      subtitle={editando ? 'Edite as informações do profissional' : 'Lista de dentistas cadastrados no sistema'}
    >
      <div className="proc-form-page dentist-form-page dentist-detail-page">
        <p className="dentist-local-notice" role="status">{AVISO_DENTISTAS_LOCAL}</p>
        <div className="dentist-detail-toolbar">
          {dentista ? (
            <span className={'status-pill' + (dentista.ativo ? '' : ' off')}>
              Status: {dentista.ativo ? 'Ativo' : 'Desativado'}
            </span>
          ) : <span />}
          <div className="icon-group">
            <IconButton label="Voltar para dentistas" size="lg" onClick={() => navigate('/dentistas')}>
              <ChevronLeftIcon />
            </IconButton>
            {isAdmin && dentista && (
              <>
                <IconButton
                  label={editando ? 'Cancelar edição' : 'Editar dentista'}
                  size="lg"
                  ativo={editando}
                  onClick={() => setEditando(!editando)}
                >
                  <PencilIcon />
                </IconButton>
                {dentista.ativo && (
                  <IconButton label="Desativar dentista" size="lg" onClick={() => setConfirmarDesativar(true)}>
                    <PowerIcon />
                  </IconButton>
                )}
              </>
            )}
          </div>
        </div>

        {editando && (
          <p className="proc-edit-hint" role="status">
            Modo de edição — altere os campos e clique em <b>Salvar alterações</b>.
          </p>
        )}

        {erro && !editando && (
          <div className="proc-alert" role="alert">
            <span>{erro}</span>
            <Link to="/dentistas" className="proc-link-btn">Voltar para a lista</Link>
          </div>
        )}

        {carregando && (
          <div className="proc-card" aria-busy="true">
            {[0, 1, 2].map((item) => (
              <div key={item} className="proc-field">
                <span className="skeleton-bar short" />
                <span className="skeleton-bar tall" />
              </div>
            ))}
          </div>
        )}

        {dentista && (
          editando ? (
            <DentistaForm
              key={`${editando}-${dentista.id}-${dentista.email}`}
              inicial={dentista}
              enviando={salvando}
              erroServidor={erro}
              submitLabel="Salvar alterações"
              onSubmit={salvar}
              onCancelar={() => setEditando(false)}
            />
          ) : (
            <section className="dentist-detail-card">
              <div className="dentist-profile">
                <span className="dentist-avatar">
                  {dentista.fotoPerfil ? (
                    <img src={dentista.fotoPerfil} alt={`Foto de ${dentista.nome}`} />
                  ) : (
                    <span>{dentista.nome.trim().charAt(0).toUpperCase()}</span>
                  )}
                </span>
                <div className="dentist-profile-main">
                  <h2>{dentista.nome}</h2>
                  <p>Especialidade: {dentista.especialidade || 'Não informada'}</p>
                  <p>{dentista.cro}</p>
                </div>
                <div className="dentist-repass">
                  <span>Repasse</span>
                  <strong>{dentista.porcentagemRepasse}%</strong>
                </div>
              </div>

              <div className="dentist-detail-field">
                <span>E-mail</span>
                <p>{dentista.email}</p>
              </div>

              {dentista.observacoes && (
                <div className="dentist-detail-field">
                  <span>Observações</span>
                  <p>{dentista.observacoes}</p>
                </div>
              )}

              <div className="dentist-detail-field">
                <span>Procedimentos que o profissional realiza</span>
                {procedimentosVinculados.length > 0 ? (
                  <ul className="dentist-detail-procedures">
                    {procedimentosVinculados.map((procedimento) => {
                      const quantidade =
                        dentista.quantidadesRealizadas.find((item) => item.procedimentoId === procedimento.id)
                          ?.quantidade ?? 0;
                      return (
                        <li key={procedimento.id}>
                          <span>{procedimento.nome}</span>
                          <span className="dentist-procedure-count">
                            Quantidade realizada <b>{quantidade}</b>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p>Nenhum procedimento vinculado.</p>
                )}
              </div>
            </section>
          )
        )}
      </div>

      <ConfirmDialog
        aberto={confirmarDesativar}
        titulo="Desativar dentista?"
        confirmarLabel="Desativar"
        processandoLabel="Desativando…"
        processando={desativando}
        tipo="aviso"
        onConfirmar={desativar}
        onCancelar={() => setConfirmarDesativar(false)}
      >
        <p>Tem certeza que deseja desativar o dentista <b>{dentista?.nome}</b>?</p>
        <p>A ação poderá ser revertida.</p>
      </ConfirmDialog>
    </Layout>
  );
}
