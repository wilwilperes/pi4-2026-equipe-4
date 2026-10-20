import { useState, type FormEvent } from 'react';
import { AlertIcon } from '../../components/icons';
import { formatValorBr, parseValorBr } from '../../services/procedimentos';
import type { DadosProcedimento, Procedimento } from '../../types';

const MSG_OBRIGATORIOS = 'O preenchimento de todos os campos é obrigatório';
const MSG_VALOR = 'Valor base deve ser um número positivo com até 2 casas decimais';

type Campo = 'nome' | 'descricao' | 'valor';

interface ProcedimentoFormProps {
  inicial?: Procedimento;
  somenteLeitura?: boolean;
  bloqueado?: boolean;
  enviando?: boolean;
  submitLabel?: string;
  enviandoLabel?: string;
  onSubmit?: (dados: DadosProcedimento) => void;
  onCancelar?: () => void;
  autoFocus?: boolean;
}

export default function ProcedimentoForm({
  inicial,
  somenteLeitura = false,
  bloqueado = false,
  enviando = false,
  submitLabel = 'Salvar',
  enviandoLabel = 'Salvando…',
  onSubmit,
  onCancelar,
  autoFocus = false,
}: ProcedimentoFormProps) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [valor, setValor] = useState(inicial ? formatValorBr(inicial.valorBase) : '');
  const [tentou, setTentou] = useState(false);
  const [invalidos, setInvalidos] = useState<Set<Campo>>(new Set());
  const [aviso, setAviso] = useState<string | null>(null);

  function validar(): DadosProcedimento | null {
    const faltando = new Set<Campo>();
    if (!nome.trim()) faltando.add('nome');
    if (!descricao.trim()) faltando.add('descricao');
    if (!valor.trim()) faltando.add('valor');
    if (faltando.size) {
      setInvalidos(faltando);
      setAviso(MSG_OBRIGATORIOS);
      return null;
    }
    const valorBase = parseValorBr(valor);
    if (valorBase === null || valorBase < 0.01) {
      setInvalidos(new Set<Campo>(['valor']));
      setAviso(MSG_VALOR);
      return null;
    }
    setInvalidos(new Set());
    setAviso(null);
    return { nome: nome.trim(), descricao: descricao.trim(), valorBase };
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    const dados = validar();
    if (dados) onSubmit?.(dados);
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
            <label htmlFor="proc-nome">Nome do procedimento {obrigatorio}</label>
            <input
              id="proc-nome"
              type="text"
              placeholder="Ex.: Consulta odontológica inicial"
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
            <label htmlFor="proc-descricao">Descrição {obrigatorio}</label>
            <textarea
              id="proc-descricao"
              rows={2}
              placeholder="Ex.: Avaliação clínica, anamnese e orientação inicial."
              value={descricao}
              onChange={(e) => alterar(setDescricao, 'descricao', e.target.value)}
              readOnly={somenteLeitura}
              aria-invalid={invalidos.has('descricao')}
              aria-required={!somenteLeitura}
              maxLength={500}
            />
          </div>

          <div className="proc-field">
            <label htmlFor="proc-valor">
              Valor base (R$) <span className="proc-field-hint">Número positivo (2 casas decimais)</span>{' '}
              {obrigatorio}
            </label>
            <input
              id="proc-valor"
              type="text"
              inputMode="decimal"
              placeholder="0,00"
              value={valor}
              onChange={(e) => alterar(setValor, 'valor', e.target.value)}
              readOnly={somenteLeitura}
              aria-invalid={invalidos.has('valor')}
              aria-required={!somenteLeitura}
            />
          </div>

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
