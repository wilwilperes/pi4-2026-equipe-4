import { useState, type FormEvent } from 'react';
import { AlertIcon } from '../../components/icons';
import ProfilePhotoField from '../../components/ProfilePhotoField';
import { formatarCpf, somenteDigitos } from '../../services/pacientes';
import type { DadosPaciente, Paciente } from '../../types';

const MSG_OBRIGATORIOS = 'O preenchimento de todos os campos é obrigatório';
const MSG_CPF = 'CPF deve conter 11 dígitos';

type Campo = 'nome' | 'cpf';

interface PacienteFormProps {
  inicial?: Paciente;
  somenteLeitura?: boolean;
  enviando?: boolean;
  submitLabel?: string;
  enviandoLabel?: string;
  onSubmit?: (dados: DadosPaciente, foto: File | null, removerFoto: boolean) => void;
  onCancelar?: () => void;
  autoFocus?: boolean;
}

export default function PacienteForm({
  inicial,
  somenteLeitura = false,
  enviando = false,
  submitLabel = 'Salvar',
  enviandoLabel = 'Salvando…',
  onSubmit,
  onCancelar,
  autoFocus = false,
}: PacienteFormProps) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [cpf, setCpf] = useState(inicial ? formatarCpf(inicial.cpf) : '');
  const [tentou, setTentou] = useState(false);
  const [invalidos, setInvalidos] = useState<Set<Campo>>(new Set());
  const [aviso, setAviso] = useState<string | null>(null);
  const [fotoSelecionada, setFotoSelecionada] = useState<File | null>(null);
  const [removerFoto, setRemoverFoto] = useState(false);

  function validar(): DadosPaciente | null {
    const faltando = new Set<Campo>();
    if (!nome.trim()) faltando.add('nome');
    if (!cpf.trim()) faltando.add('cpf');
    if (faltando.size) {
      setInvalidos(faltando);
      setAviso(MSG_OBRIGATORIOS);
      return null;
    }
    if (somenteDigitos(cpf).length !== 11) {
      setInvalidos(new Set<Campo>(['cpf']));
      setAviso(MSG_CPF);
      return null;
    }
    setInvalidos(new Set());
    setAviso(null);
    return { nome: nome.trim(), cpf: somenteDigitos(cpf) };
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    const dados = validar();
    if (dados) onSubmit?.(dados, fotoSelecionada, removerFoto);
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
        <fieldset disabled={enviando}>
          <div className="proc-field">
            <label htmlFor="paciente-nome">Nome completo {obrigatorio}</label>
            <input
              id="paciente-nome"
              type="text"
              placeholder="Ex.: Maria da Silva"
              autoComplete="off"
              value={nome}
              onChange={(e) => alterar(setNome, 'nome', e.target.value)}
              readOnly={somenteLeitura}
              aria-invalid={invalidos.has('nome')}
              aria-required={!somenteLeitura}
              maxLength={120}
              autoFocus={autoFocus}
            />
          </div>

          <div className="proc-field">
            <label htmlFor="paciente-cpf">
              CPF <span className="proc-field-hint">11 dígitos</span> {obrigatorio}
            </label>
            <input
              id="paciente-cpf"
              type="text"
              inputMode="numeric"
              placeholder="000.000.000-00"
              autoComplete="off"
              value={cpf}
              onChange={(e) => alterar(setCpf, 'cpf', formatarCpf(e.target.value))}
              readOnly={somenteLeitura}
              aria-invalid={invalidos.has('cpf')}
              aria-required={!somenteLeitura}
            />
          </div>

          <ProfilePhotoField
            nome={nome}
            fotoUrl={inicial?.fotoUrl}
            arquivo={fotoSelecionada}
            removerFoto={removerFoto}
            somenteLeitura={somenteLeitura}
            onArquivoChange={setFotoSelecionada}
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
