import { useState, type FormEvent } from 'react';
import { AlertIcon, CheckCircleIcon, CloseIcon, EyeIcon, EyeOffIcon } from '../../components/icons';
import ProfilePhotoField from '../../components/ProfilePhotoField';
import {
  FUNCOES,
  REQUISITOS_SENHA,
  SENHA_MAX,
  erroEmail,
  funcaoInfo,
  senhaValida,
} from '../../services/usuarios';
import type { DadosUsuario, Funcao, Usuario } from '../../types';

const MSG_OBRIGATORIOS = 'O preenchimento de todos os campos é obrigatório';
const MSG_EMAIL = 'Informe um e-mail válido';
const MSG_SENHA = 'A senha deve ter no mínimo 8 caracteres, com 1 letra maiúscula, 1 minúscula e 1 número';
const MSG_SENHA_CAMPO = 'A senha ainda não atende a todos os requisitos.';

type Campo = 'nome' | 'email' | 'senha' | 'funcao';

interface UsuarioFormProps {
  inicial?: Usuario;
  comSenha?: boolean;
  somenteLeitura?: boolean;
  bloqueado?: boolean;
  enviando?: boolean;
  submitLabel?: string;
  enviandoLabel?: string;
  onSubmit?: (dados: DadosUsuario, arquivo: File | null, removerFoto: boolean) => void;
  onCancelar?: () => void;
  autoFocus?: boolean;
  emailRecusado?: { email: string; mensagem: string } | null;
}

export default function UsuarioForm({
  inicial,
  comSenha = false,
  somenteLeitura = false,
  bloqueado = false,
  enviando = false,
  submitLabel = 'Salvar',
  enviandoLabel = 'Salvando…',
  onSubmit,
  onCancelar,
  autoFocus = false,
  emailRecusado = null,
}: UsuarioFormProps) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [email, setEmail] = useState(inicial?.email ?? '');
  const [senha, setSenha] = useState('');
  const [funcao, setFuncao] = useState<Funcao | ''>(inicial?.funcoes[0] ?? '');
  const [verSenha, setVerSenha] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [invalidos, setInvalidos] = useState<Set<Campo>>(new Set());
  const [aviso, setAviso] = useState<string | null>(null);
  const [emailErro, setEmailErro] = useState<string | null>(null);
  const [senhaTocada, setSenhaTocada] = useState(false);
  const [arquivoFoto, setArquivoFoto] = useState<File | null>(null);
  const [removerFoto, setRemoverFoto] = useState(false);

  const recusa =
    emailRecusado && email.trim().toLowerCase() === emailRecusado.email ? emailRecusado.mensagem : null;
  const mensagemEmail = emailErro ?? recusa;

  function validar(): DadosUsuario | null {
    const faltando = new Set<Campo>();
    if (!nome.trim()) faltando.add('nome');
    if (!email.trim()) faltando.add('email');
    if (comSenha && !senha) faltando.add('senha');
    if (!funcao) faltando.add('funcao');
    if (faltando.size) {
      setInvalidos(faltando);
      setAviso(MSG_OBRIGATORIOS);
      return null;
    }
    const problemaEmail = erroEmail(email);
    if (problemaEmail) {
      setEmailErro(problemaEmail);
      setInvalidos(new Set<Campo>(['email']));
      setAviso(MSG_EMAIL);
      return null;
    }
    if (comSenha && !senhaValida(senha)) {
      setInvalidos(new Set<Campo>(['senha']));
      setAviso(MSG_SENHA);
      return null;
    }
    setInvalidos(new Set());
    setAviso(null);
    return {
      nome: nome.trim(),
      email: email.trim().toLowerCase(),
      ...(comSenha ? { senha } : {}),
      funcoes: [funcao as Funcao],
    };
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    const dados = validar();
    if (dados) onSubmit?.(dados, arquivoFoto, removerFoto);
  }

  function marcar(campo: Campo, invalido: boolean) {
    const novos = new Set(invalidos);
    if (invalido) novos.add(campo);
    else novos.delete(campo);
    setInvalidos(novos);
    if (!invalido && novos.size === 0) setAviso(null);
  }

  function validarEmailAoSair() {
    if (somenteLeitura) return;
    const problema = erroEmail(email);
    setEmailErro(problema);
    if (problema) marcar('email', true);
  }

  function alterarEmail(v: string) {
    setEmail(v);
    if (emailErro || invalidos.has('email')) {
      const problema = v.trim() ? erroEmail(v) : null;
      setEmailErro(problema);
      if (!problema && (v.trim() || !tentou)) marcar('email', false);
    }
  }

  function validarSenhaAoSair() {
    setSenhaTocada(true);
    if (senha && !senhaValida(senha)) marcar('senha', true);
  }

  function alterarSenha(v: string) {
    setSenha(v);
    if (invalidos.has('senha') && senhaValida(v)) marcar('senha', false);
  }

  function alterar(setter: (v: string) => void, campo: Campo, v: string) {
    setter(v);
    if (tentou && invalidos.has(campo) && v.trim()) {
      const resto = new Set(invalidos);
      resto.delete(campo);
      setInvalidos(resto);
      if (resto.size === 0) setAviso(null);
    }
  }

  const obrigatorio = tentou && !somenteLeitura && (
    <span className="req" aria-hidden="true">
      *
    </span>
  );

  return (
    <>
      {aviso && (
        <div className="proc-alert centered" role="alert">
          <AlertIcon className="proc-alert-icon" />
          <span>{aviso}</span>
          <AlertIcon className="proc-alert-icon" />
        </div>
      )}

      <form className={'proc-card' + (somenteLeitura ? '' : ' editavel')} onSubmit={handleSubmit} noValidate>
        <fieldset disabled={bloqueado || enviando}>
          <div className="proc-field">
            <label htmlFor="user-nome">Nome {obrigatorio}</label>
            <input
              id="user-nome"
              type="text"
              placeholder="Digite o nome do usuário"
              value={nome}
              onChange={(e) => alterar(setNome, 'nome', e.target.value)}
              readOnly={somenteLeitura}
              aria-invalid={invalidos.has('nome')}
              aria-required={!somenteLeitura}
              autoComplete="off"
              maxLength={120}
              autoFocus={autoFocus}
            />
          </div>

          <div className="proc-field">
            <label htmlFor="user-email">E-mail {obrigatorio}</label>
            <input
              id="user-email"
              type="email"
              inputMode="email"
              placeholder="Digite o e-mail do usuário"
              value={email}
              onChange={(e) => alterarEmail(e.target.value)}
              onBlur={validarEmailAoSair}
              readOnly={somenteLeitura}
              aria-invalid={invalidos.has('email') || Boolean(recusa)}
              aria-required={!somenteLeitura}
              aria-describedby={mensagemEmail ? 'user-email-erro' : undefined}
              autoCapitalize="none"
              spellCheck={false}
              autoComplete="off"
              maxLength={160}
            />
            {mensagemEmail && !somenteLeitura && (
              <p id="user-email-erro" className="field-error" role="alert">
                <AlertIcon className="field-error-icon" />
                {mensagemEmail}
              </p>
            )}
          </div>

          {comSenha && (
            <div className="proc-field">
              <label htmlFor="user-senha">
                Senha{' '}
                <span className="proc-field-hint">(mínimo 8 caracteres, com 1 letra maiúscula, 1 minúscula e 1 número)</span>{' '}
                {obrigatorio}
              </label>
              <div className="senha-wrap">
                <input
                  id="user-senha"
                  type={verSenha ? 'text' : 'password'}
                  placeholder="Digite a senha do usuário"
                  value={senha}
                  onChange={(e) => alterarSenha(e.target.value)}
                  onBlur={validarSenhaAoSair}
                  aria-invalid={invalidos.has('senha')}
                  aria-required="true"
                  aria-describedby="user-senha-req"
                  autoComplete="new-password"
                  maxLength={SENHA_MAX}
                />
                <button
                  type="button"
                  className="senha-toggle"
                  onClick={() => setVerSenha((v) => !v)}
                  aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  aria-pressed={verSenha}
                >
                  {verSenha ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
              {(senha || senhaTocada || tentou) && (
                <ul id="user-senha-req" className="senha-req" aria-label="Requisitos da senha">
                  {REQUISITOS_SENHA.map((r) => {
                    const ok = r.ok(senha);
                    const estado = ok ? 'ok' : senhaTocada || tentou ? 'falta' : '';
                    return (
                      <li key={r.id} className={estado}>
                        {ok ? <CheckCircleIcon /> : estado ? <CloseIcon /> : <span className="senha-req-dot" />}
                        {r.label}
                        <span className="sr-only">{ok ? ' — atendido' : ' — pendente'}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {invalidos.has('senha') && senha && (
                <p className="field-error" role="alert">
                  <AlertIcon className="field-error-icon" />
                  {MSG_SENHA_CAMPO}
                </p>
              )}
            </div>
          )}

          <div className="proc-field">
            <label htmlFor="user-funcao">Função {obrigatorio}</label>
            {somenteLeitura ? (
              <input id="user-funcao" type="text" value={funcao ? funcaoInfo(funcao).label : ''} readOnly />
            ) : (
              <select
                id="user-funcao"
                value={funcao}
                onChange={(e) => alterar((v) => setFuncao(v as Funcao | ''), 'funcao', e.target.value)}
                aria-invalid={invalidos.has('funcao')}
                aria-required="true"
                className={funcao ? '' : 'placeholder'}
              >
                <option value="" disabled>
                  Selecione a função do usuário
                </option>
                {FUNCOES.map((f) => (
                  <option key={f.valor} value={f.valor}>
                    {f.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <ProfilePhotoField
            nome={nome}
            fotoUrl={inicial?.fotoUrl}
            arquivo={arquivoFoto}
            removerFoto={removerFoto}
            somenteLeitura={somenteLeitura}
            onArquivoChange={setArquivoFoto}
            onRemoverFotoChange={setRemoverFoto}
          />

          {!somenteLeitura && (
            <div className="proc-form-actions">
              {onCancelar && (
                <button type="button" className="btn-secondary" onClick={onCancelar}>
                  Cancelar
                </button>
              )}
              <button type="submit" className="proc-btn">
                {enviando ? enviandoLabel : submitLabel}
              </button>
            </div>
          )}
        </fieldset>
      </form>
    </>
  );
}
