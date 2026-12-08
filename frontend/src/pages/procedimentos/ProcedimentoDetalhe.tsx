import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import { ChevronLeftIcon, PencilIcon, PowerIcon, TrashIcon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import {
  buscarProcedimento,
  editarProcedimento,
  excluirProcedimento,
} from '../../services/procedimentos';
import { mensagemErro } from '../../services/comum';
import type { DadosProcedimento, Procedimento } from '../../types';
import ProcedimentoForm from './ProcedimentoForm';

export default function ProcedimentoDetalhe() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.funcoes.includes('ADMIN') ?? false;

  const [procedimento, setProcedimento] = useState<Procedimento | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  const editando = isAdmin && params.get('editar') === '1';

  function setEditando(ligar: boolean) {
    setParams(ligar ? { editar: '1' } : {}, { replace: true });
  }

  useEffect(() => {
    buscarProcedimento(id)
      .then(setProcedimento)
      .catch((e) => {
        if (e instanceof ApiError && (e.status === 404 || e.status === 400)) setErro('Procedimento não encontrado.');
        else setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar o procedimento.');
      })
      .finally(() => setCarregando(false));
  }, [id]);

  async function salvar(dados: DadosProcedimento) {
    if (!procedimento) return;
    setSalvando(true);
    try {
      const atualizado = await editarProcedimento(procedimento.id, dados);
      setProcedimento(atualizado?.id ? atualizado : { ...procedimento, ...dados });
      setEditando(false);
      toast.sucesso('Procedimento atualizado com sucesso.');
    } catch (e) {
      toast.erro(mensagemErro(e, 'salvar as alterações'));
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!procedimento) return;
    setExcluindo(true);
    try {
      await excluirProcedimento(procedimento.id);
      toast.sucesso(`Procedimento “${procedimento.nome}” excluído com sucesso.`);
      navigate('/procedimentos');
    } catch (e) {
      toast.erro(mensagemErro(e, 'excluir o procedimento'));
      setExcluindo(false);
      setConfirmarExclusao(false);
    }
  }

  return (
    <Layout
      title="Procedimentos da clínica"
      subtitle={editando ? 'Edite as informações do procedimento' : 'Gerencie os serviços oferecidos pela clínica e edite suas configurações'}
    >
      <div className="proc-form-page">
        <div className="proc-form-head">
          {procedimento ? (
            <span className={'status-pill' + (procedimento.ativo ? '' : ' off')}>
              Status: {procedimento.ativo ? 'Ativo' : 'Desativado'}
            </span>
          ) : (
            <span />
          )}
          <div className="icon-group">
            <IconButton label="Voltar para procedimentos" size="lg" onClick={() => navigate('/procedimentos')}>
              <ChevronLeftIcon />
            </IconButton>
            {isAdmin && procedimento && (
              <>
                <IconButton
                  label={editando ? 'Cancelar edição' : 'Editar procedimento'}
                  size="lg"
                  ativo={editando}
                  onClick={() => setEditando(!editando)}
                >
                  <PencilIcon />
                </IconButton>
                {procedimento.ativo ? (
                  <IconButton label="Excluir procedimento" size="lg" variante="perigo" onClick={() => setConfirmarExclusao(true)}>
                    <TrashIcon />
                  </IconButton>
                ) : (
                  <IconButton label="Reativar" size="lg" variante="sucesso" indisponivel="Aguardando rota de reativação no backend">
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

        {erro && (
          <div className="proc-alert" role="alert">
            <span>{erro}</span>
            <Link to="/procedimentos" className="proc-link-btn">
              Voltar para a lista
            </Link>
          </div>
        )}

        {carregando && (
          <div className="proc-card" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="proc-field">
                <span className="skeleton-bar short" />
                <span className="skeleton-bar tall" />
              </div>
            ))}
          </div>
        )}

        {procedimento && (
          <ProcedimentoForm
            key={`${editando}-${procedimento.nome}-${procedimento.valorBase}`}
            inicial={procedimento}
            somenteLeitura={!editando}
            enviando={salvando}
            submitLabel="Salvar alterações"
            enviandoLabel="Salvando…"
            onSubmit={salvar}
            onCancelar={() => setEditando(false)}
            autoFocus={editando}
          />
        )}
      </div>

      <ConfirmDialog
        aberto={confirmarExclusao}
        titulo="Excluir procedimento?"
        confirmarLabel="Sim, excluir"
        processando={excluindo}
        onConfirmar={excluir}
        onCancelar={() => setConfirmarExclusao(false)}
      >
        <p>
          O procedimento <b>{procedimento?.nome}</b> deixará de aparecer para novos registros de serviço.
        </p>
        <p>Os atendimentos já registrados com ele não serão alterados.</p>
      </ConfirmDialog>
    </Layout>
  );
}
