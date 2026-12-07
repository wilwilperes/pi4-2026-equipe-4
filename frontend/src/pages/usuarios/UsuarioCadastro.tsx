import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import IconButton from '../../components/IconButton';
import ResultDialog from '../../components/ResultDialog';
import { ChevronLeftIcon } from '../../components/icons';
import { ApiError } from '../../services/api';
import { mensagemErro } from '../../services/comum';
import { cadastrarUsuario, enviarFotoUsuario, funcaoInfo } from '../../services/usuarios';
import type { DadosUsuario, Usuario } from '../../types';
import UsuarioForm from './UsuarioForm';

interface Falha {
  mensagem: string;
  dica: string;
  status: number;
  dados: DadosUsuario;
  arquivo: File | null;
}

function dicaErro(status: number): string {
  if (status === 409) return 'Use outro e-mail ou confira se essa pessoa já está na lista de usuários.';
  if (status === 0) return 'Verifique sua conexão com a internet e tente novamente.';
  if (status === 400) return 'Revise os dados informados e tente novamente.';
  if (status === 401 || status === 403) return 'Entre novamente com uma conta de administrador.';
  return 'Tente novamente em alguns instantes. Se o problema continuar, avise o suporte.';
}

export default function UsuarioCadastro() {
  const navigate = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const [criado, setCriado] = useState<Usuario | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [emailRecusado, setEmailRecusado] = useState<{ email: string; mensagem: string } | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [erroFoto, setErroFoto] = useState<string | null>(null);

  async function cadastrar(dados: DadosUsuario, arquivo: File | null) {
    setEnviando(true);
    try {
      let novo = await cadastrarUsuario(dados);
      setErroFoto(null);
      if (arquivo) {
        try {
          novo = await enviarFotoUsuario(novo.id, arquivo);
        } catch (error) {
          setErroFoto(mensagemErro(error, 'enviar a foto do usuário'));
        }
      }
      setEmailRecusado(null);
      setCriado(novo);
    } catch (e) {
      const status = e instanceof ApiError ? e.status : -1;
      if (status === 409) setEmailRecusado({ email: dados.email, mensagem: 'Este e-mail já está em uso por outro usuário.' });
      setFalha({ mensagem: mensagemErro(e, 'cadastrar o usuário'), dica: dicaErro(status), status, dados, arquivo });
    } finally {
      setEnviando(false);
    }
  }

  const fecharFalha = useCallback(() => {
    const corrigirEmail = falha?.status === 409;
    setFalha(null);
    if (corrigirEmail) {
      requestAnimationFrame(() => {
        const campo = document.getElementById('user-email') as HTMLInputElement | null;
        campo?.focus();
        campo?.select();
      });
    }
  }, [falha]);

  const fecharSucesso = useCallback(() => {
    if (criado) navigate(`/usuarios/${criado.id}`);
  }, [criado, navigate]);

  function cadastrarOutro() {
    setCriado(null);
    setErroFoto(null);
    setFormKey((k) => k + 1);
  }

  function tentarNovamente() {
    if (!falha) return;
    const { dados, arquivo } = falha;
    setFalha(null);
    cadastrar(dados, arquivo);
  }

  const podeRepetir = falha && (falha.status === 0 || falha.status >= 500);

  return (
    <Layout title="Cadastro de usuário" subtitle="Preencha os dados abaixo para criar um novo usuário">
      <div className="proc-form-page">
        <div className="proc-form-head">
          <div>
            <h2 className="proc-form-title">Cadastro de usuário</h2>
            <p className="proc-form-sub">Preencha os campos abaixo para criar um novo usuário.</p>
          </div>
          <div className="icon-group">
            <IconButton label="Voltar para usuários" size="lg" onClick={() => navigate('/usuarios')}>
              <ChevronLeftIcon />
            </IconButton>
          </div>
        </div>

        <UsuarioForm
          key={formKey}
          comSenha
          enviando={enviando}
          submitLabel="Cadastrar usuário"
          enviandoLabel="Cadastrando…"
          onSubmit={cadastrar}
          emailRecusado={emailRecusado}
          autoFocus
        />
      </div>

      <ResultDialog
        aberto={criado !== null}
        tipo="sucesso"
        titulo="Usuário cadastrado!"
        onFechar={fecharSucesso}
        acoes={
          <>
            <button type="button" className="btn-secondary" onClick={cadastrarOutro}>
              Cadastrar outro
            </button>
            <button type="button" className="proc-btn" data-principal onClick={fecharSucesso}>
              Ver usuário
            </button>
          </>
        }
      >
        <p>O acesso foi criado e já pode ser usado para entrar no sistema.</p>
        {erroFoto && <p role="alert">O usuário foi cadastrado, mas {erroFoto} Você poderá tentar novamente na edição do perfil.</p>}
        {criado && (
          <dl className="result-resumo">
            <div>
              <dt>Nome</dt>
              <dd>{criado.nome}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>{criado.email}</dd>
            </div>
            <div>
              <dt>Função</dt>
              <dd>{funcaoInfo(criado.funcoes[0]).label}</dd>
            </div>
          </dl>
        )}
        <p className="result-dica">Informe ao usuário o e-mail e a senha definidos para o primeiro acesso.</p>
      </ResultDialog>

      <ResultDialog
        aberto={falha !== null}
        tipo="erro"
        titulo="Não foi possível cadastrar"
        onFechar={fecharFalha}
        acoes={
          podeRepetir ? (
            <>
              <button type="button" className="btn-secondary" onClick={fecharFalha}>
                Revisar dados
              </button>
              <button type="button" className="proc-btn" data-principal onClick={tentarNovamente}>
                Tentar novamente
              </button>
            </>
          ) : (
            <button type="button" className="proc-btn" data-principal onClick={fecharFalha}>
              {falha?.status === 409 ? 'Corrigir e-mail' : 'Revisar dados'}
            </button>
          )
        }
      >
        <p>
          <b>{falha?.mensagem}</b>
        </p>
        <p>{falha?.dica}</p>
        <p className="result-dica">Os dados preenchidos foram mantidos no formulário.</p>
      </ResultDialog>
    </Layout>
  );
}
