import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CheckCircleIcon, CloseIcon, EyeIcon, EyeOffIcon } from '../components/icons';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/logo-integrare.png';
import { ApiError } from '../services/api';
import {
  MSG_SENHA_REDEFINIDA,
  redefinirSenha,
  solicitarCodigo,
  verificarCodigo,
} from '../services/recuperacaoSenha';
import { REQUISITOS_SENHA, SENHA_MAX, senhaValida } from '../services/usuarios';

type Etapa = 'email' | 'codigo' | 'senha';

const MSG_PEDIDO = 'Se o e-mail estiver cadastrado, enviaremos um código de verificação.';
const MSG_AGUARDE = 'Aguarde 60 segundos para solicitar um novo código.';
const MSG_CODIGO = 'Código inválido ou expirado.';
const MSG_TENTATIVAS = 'Muitas tentativas incorretas. Solicite um novo código.';
const MSG_PERMISSAO = 'Permissão inválida ou expirada. Solicite um novo código.';
const MSG_SENHA = 'A senha deve ter no mínimo 8 caracteres, com 1 letra maiúscula, 1 minúscula e 1 número';
const MSG_CONFIRMACAO = 'A confirmação deve ser igual à nova senha.';
const INTERVALO_REENVIO = 60;

function mensagemFalha(e: unknown, padrao: string): string {
  if (e instanceof ApiError && e.status === 0) return e.message;
  return padrao;
}

export default function RecuperarSenha() {
  const { user, carregando } = useAuth();
  const navigate = useNavigate();

  const [etapa, setEtapa] = useState<Etapa>('email');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [tentouSenha, setTentouSenha] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [reiniciar, setReiniciar] = useState(false);
  const [espera, setEspera] = useState(0);

  useEffect(() => {
    if (espera <= 0) return;
    const timer = window.setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [espera]);

  if (!carregando && user) {
    return <Navigate to="/dashboard" replace />;
  }

  function voltarAoInicio() {
    setEtapa('email');
    setCodigo('');
    setResetToken('');
    setSenha('');
    setConfirmacao('');
    setTentouSenha(false);
    setErro(null);
    setInfo(null);
    setReiniciar(false);
  }

  async function pedirCodigo() {
    setEnviando(true);
    setErro(null);
    try {
      await solicitarCodigo(email.trim());
      setEtapa('codigo');
      setCodigo('');
      setReiniciar(false);
      setInfo(MSG_PEDIDO);
      setEspera(INTERVALO_REENVIO);
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) {
        setErro(MSG_AGUARDE);
      } else {
        setErro(mensagemFalha(e, 'Não foi possível solicitar o código. Tente novamente.'));
      }
    } finally {
      setEnviando(false);
    }
  }

  function enviarEmail(e: FormEvent) {
    e.preventDefault();
    void pedirCodigo();
  }

  async function enviarCodigo(e: FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(codigo)) {
      setErro('Informe o código de 6 dígitos enviado ao seu e-mail.');
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      const token = await verificarCodigo(email.trim(), codigo);
      setResetToken(token);
      setEtapa('senha');
      setInfo(null);
    } catch (falha) {
      if (falha instanceof ApiError && /too many|tentativas/i.test(falha.message)) {
        setErro(MSG_TENTATIVAS);
        setReiniciar(true);
        setEspera(0);
      } else {
        setErro(mensagemFalha(falha, MSG_CODIGO));
      }
    } finally {
      setEnviando(false);
    }
  }

  async function enviarSenha(e: FormEvent) {
    e.preventDefault();
    setTentouSenha(true);
    if (!senhaValida(senha)) {
      setErro(MSG_SENHA);
      return;
    }
    if (senha !== confirmacao) {
      setErro(MSG_CONFIRMACAO);
      return;
    }
    setEnviando(true);
    setErro(null);
    try {
      await redefinirSenha(resetToken, senha);
      navigate('/', { replace: true, state: { aviso: MSG_SENHA_REDEFINIDA } });
    } catch (falha) {
      if (falha instanceof ApiError && falha.status === 400) {
        setErro(MSG_PERMISSAO);
        setReiniciar(true);
      } else {
        setErro(mensagemFalha(falha, 'Não foi possível redefinir a senha. Tente novamente.'));
      }
      setEnviando(false);
    }
  }

  const titulos: Record<Etapa, { titulo: string; texto: string }> = {
    email: {
      titulo: 'Esqueci minha senha',
      texto: 'Informe o e-mail cadastrado para receber um código de verificação.',
    },
    codigo: {
      titulo: 'Verificar código',
      texto: `Digite o código de 6 dígitos enviado para ${email.trim()}. O código vale por 10 minutos.`,
    },
    senha: {
      titulo: 'Nova senha',
      texto: 'Defina a nova senha de acesso. Você terá 15 minutos para concluir.',
    },
  };

  const passo = etapa === 'email' ? 1 : etapa === 'codigo' ? 2 : 3;

  return (
    <main className="login-screen">
      <section className="login-card" aria-labelledby="recuperar-titulo">
        <header className="login-brand">
          <img src={logo} alt="" className="login-logo recovery-logo" width={120} height={120} />
          <p className="recovery-step">Etapa {passo} de 3</p>
          <h1 id="recuperar-titulo" className="login-title">
            {titulos[etapa].titulo}
          </h1>
          <p className="recovery-text">{titulos[etapa].texto}</p>
        </header>

        {info && !erro && (
          <div className="login-info" role="status">
            {info}
          </div>
        )}

        {erro && (
          <div className="login-error" role="alert">
            {erro}
          </div>
        )}

        {reiniciar ? (
          <div className="login-form">
            <button type="button" className="login-submit" onClick={voltarAoInicio}>
              Solicitar novo código
            </button>
          </div>
        ) : etapa === 'email' ? (
          <form className="login-form" onSubmit={enviarEmail}>
            <div className="login-field">
              <label htmlFor="recuperar-email">E-mail</label>
              <div className="login-input">
                <input
                  id="recuperar-email"
                  type="email"
                  placeholder="Digite seu e-mail"
                  autoComplete="username"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="login-submit" disabled={enviando}>
              {enviando ? 'Enviando…' : 'Enviar código'}
            </button>
          </form>
        ) : etapa === 'codigo' ? (
          <form className="login-form" onSubmit={enviarCodigo}>
            <div className="login-field">
              <label htmlFor="recuperar-codigo">Código de verificação</label>
              <div className="login-input">
                <input
                  id="recuperar-codigo"
                  className="recovery-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  maxLength={6}
                  required
                  autoFocus
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>
            </div>
            <button type="submit" className="login-submit" disabled={enviando}>
              {enviando ? 'Verificando…' : 'Verificar código'}
            </button>
            <button
              type="button"
              className="recovery-link-btn"
              onClick={() => void pedirCodigo()}
              disabled={enviando || espera > 0}
            >
              {espera > 0 ? `Reenviar código em ${espera}s` : 'Reenviar código'}
            </button>
          </form>
        ) : (
          <form className="login-form" onSubmit={enviarSenha} noValidate>
            <div className="login-field">
              <label htmlFor="recuperar-senha">Nova senha</label>
              <div className="login-input">
                <input
                  id="recuperar-senha"
                  type={verSenha ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={SENHA_MAX}
                  aria-describedby="recuperar-senha-req"
                  aria-invalid={tentouSenha && !senhaValida(senha)}
                  autoFocus
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
                <button
                  type="button"
                  className="login-toggle"
                  onClick={() => setVerSenha((v) => !v)}
                  aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={verSenha}
                >
                  {verSenha ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              <ul id="recuperar-senha-req" className="senha-req" aria-label="Requisitos da senha">
                {REQUISITOS_SENHA.map((r) => {
                  const ok = r.ok(senha);
                  const estado = ok ? 'ok' : tentouSenha ? 'falta' : '';
                  return (
                    <li key={r.id} className={estado}>
                      {ok ? <CheckCircleIcon /> : estado ? <CloseIcon /> : <span className="senha-req-dot" />}
                      {r.label}
                      <span className="sr-only">{ok ? ' — atendido' : ' — pendente'}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="login-field">
              <label htmlFor="recuperar-confirmacao">Confirme a nova senha</label>
              <div className="login-input">
                <input
                  id="recuperar-confirmacao"
                  type={verSenha ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={SENHA_MAX}
                  aria-invalid={tentouSenha && senha !== confirmacao}
                  value={confirmacao}
                  onChange={(e) => setConfirmacao(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="login-submit" disabled={enviando}>
              {enviando ? 'Salvando…' : 'Redefinir senha'}
            </button>
          </form>
        )}

        <p className="recovery-back">
          <Link to="/">Voltar para o login</Link>
        </p>
      </section>
    </main>
  );
}
