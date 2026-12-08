import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ConfirmDialog from '../../components/ConfirmDialog';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import { ChevronLeftIcon, PencilIcon, PowerIcon, UserOffIcon } from '../../components/icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ApiError } from '../../services/api';
import { mensagemErro } from '../../services/comum';
import {
  PROPRIA_CONTA,
  SEM_ROTA_REATIVAR,
  buscarUsuario,
  desativarUsuario,
  editarUsuario,
  enviarFotoUsuario,
  removerFotoUsuario,
} from '../../services/usuarios';
import type { DadosUsuario, Usuario } from '../../types';
import UsuarioForm from './UsuarioForm';

export default function UsuarioDetalhe() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();

  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [confirmarDesativar, setConfirmarDesativar] = useState(false);
  const [desativando, setDesativando] = useState(false);

  const editando = params.get('editar') === '1';
  const souEu = usuario?.id === user?.id;

  function setEditando(ligar: boolean) {
    setParams(ligar ? { editar: '1' } : {}, { replace: true });
  }

  useEffect(() => {
    buscarUsuario(id)
      .then((u) => (u ? setUsuario(u) : setErro('Usuário não encontrado.')))
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Não foi possível carregar o usuário.'))
      .finally(() => setCarregando(false));
  }, [id]);

  async function salvar(dados: DadosUsuario, arquivo: File | null, removerFoto: boolean) {
    if (!usuario) return;
    setSalvando(true);
    try {
      const resposta = await editarUsuario(usuario.id, dados);
      let atualizado = resposta?.id ? resposta : { ...usuario, ...dados };
      setUsuario(atualizado);
      if (arquivo) atualizado = await enviarFotoUsuario(usuario.id, arquivo);
      else if (removerFoto && usuario.fotoUrl) atualizado = await removerFotoUsuario(usuario.id);
      setUsuario(atualizado);
      setEditando(false);
      toast.sucesso('Usuário atualizado com sucesso.');
    } catch (e) {
      toast.erro(mensagemErro(e, 'salvar as alterações'));
    } finally {
      setSalvando(false);
    }
  }

  async function desativar() {
    if (!usuario) return;
    setDesativando(true);
    try {
      await desativarUsuario(usuario.id);
      setUsuario({ ...usuario, ativo: false });
      toast.sucesso(`Usuário “${usuario.nome}” desativado com sucesso.`);
    } catch (e) {
      toast.erro(mensagemErro(e, 'desativar o usuário'));
    } finally {
      setDesativando(false);
      setConfirmarDesativar(false);
    }
  }

  return (
    <Layout
      title="Usuários"
      subtitle={editando ? 'Edite as informações do usuário' : 'Consulte e gerencie os dados de acesso do usuário'}
    >
      <div className="proc-form-page">
        <div className="proc-form-head">
          {usuario ? (
            <span className={'status-pill' + (usuario.ativo ? '' : ' off')}>
              Status: {usuario.ativo ? 'Ativo' : 'Desativado'}
            </span>
          ) : (
            <span />
          )}
          <div className="icon-group">
            <IconButton label="Voltar para usuários" size="lg" onClick={() => navigate('/usuarios')}>
              <ChevronLeftIcon />
            </IconButton>
            {usuario && (
              <>
                <IconButton
                  label={editando ? 'Cancelar edição' : 'Editar usuário'}
                  size="lg"
                  ativo={editando}
                  onClick={() => setEditando(!editando)}
                >
                  <PencilIcon />
                </IconButton>
                {usuario.ativo ? (
                  <IconButton
                    label="Desativar usuário"
                    variante="perigo"
                    size="lg"
                    onClick={() => setConfirmarDesativar(true)}
                    indisponivel={souEu ? PROPRIA_CONTA : undefined}
                  >
                    <UserOffIcon />
                  </IconButton>
                ) : (
                  <IconButton label="Reativar" size="lg" variante="sucesso" indisponivel={SEM_ROTA_REATIVAR}>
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
            <Link to="/usuarios" className="proc-link-btn">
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

        {usuario && (
          <UsuarioForm
            key={`${editando}-${usuario.nome}-${usuario.email}-${usuario.funcoes.join()}`}
            inicial={usuario}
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
        aberto={confirmarDesativar}
        titulo="Desativar usuário?"
        confirmarLabel="Sim, desativar"
        processandoLabel="Desativando…"
        processando={desativando}
        onConfirmar={desativar}
        onCancelar={() => setConfirmarDesativar(false)}
      >
        <p>
          <b>{usuario?.nome}</b> perderá o acesso ao sistema e não poderá mais fazer login.
        </p>
        <p>O histórico de ações registradas por esse usuário será mantido.</p>
      </ConfirmDialog>
    </Layout>
  );
}
