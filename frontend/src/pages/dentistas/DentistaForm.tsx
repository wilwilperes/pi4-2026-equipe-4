import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { AlertIcon } from '../../components/icons';
import { listarProcedimentos } from '../../services/procedimentos';
import type { DadosDentista, Procedimento, Profissional } from '../../types';

interface DentistaFormProps {
  inicial?: Profissional;
  somenteLeitura?: boolean;
  enviando?: boolean;
  erroServidor?: string | null;
  submitLabel?: string;
  onSubmit: (dados: DadosDentista) => void;
  onCancelar?: () => void;
}

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TAMANHO_MAXIMO_FOTO = 5 * 1024 * 1024;
const TAMANHO_FOTO = 512;

async function prepararFoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecione um arquivo de imagem válido.');
  }
  if (file.size > TAMANHO_MAXIMO_FOTO) {
    throw new Error('A foto deve ter no máximo 5 MB.');
  }

  let imagem: ImageBitmap;
  try {
    imagem = await createImageBitmap(file);
  } catch {
    throw new Error('Não foi possível abrir essa imagem. Escolha outro arquivo.');
  }

  try {
    if (imagem.width * imagem.height > 25_000_000) {
      throw new Error('A resolução da foto é muito alta. Escolha uma imagem menor.');
    }
    const escala = Math.min(1, TAMANHO_FOTO / Math.max(imagem.width, imagem.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(imagem.width * escala));
    canvas.height = Math.max(1, Math.round(imagem.height * escala));
    const contexto = canvas.getContext('2d');
    if (!contexto) throw new Error('Não foi possível processar a foto.');
    contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    imagem.close();
  }
}

export default function DentistaForm({
  inicial,
  somenteLeitura = false,
  enviando = false,
  erroServidor,
  submitLabel = 'Cadastrar dentista',
  onSubmit,
  onCancelar,
}: DentistaFormProps) {
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [email, setEmail] = useState(inicial?.email ?? '');
  const [cro, setCro] = useState(inicial?.cro ?? '');
  const [especialidade, setEspecialidade] = useState(inicial?.especialidade ?? '');
  const [observacoes, setObservacoes] = useState(inicial?.observacoes ?? '');
  const [fotoPerfil, setFotoPerfil] = useState(inicial?.fotoPerfil ?? null);
  const [erroFoto, setErroFoto] = useState<string | null>(null);
  const [arrastandoFoto, setArrastandoFoto] = useState(false);
  const [repasse, setRepasse] = useState(
    inicial ? String(inicial.porcentagemRepasse).replace('.', ',') : '',
  );
  const [procedimentoIds, setProcedimentoIds] = useState<string[]>(inicial?.procedimentoIds ?? []);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [erroProcedimentos, setErroProcedimentos] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [tentouEnviar, setTentouEnviar] = useState(false);
  const inputFotoRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listarProcedimentos()
      .then(setProcedimentos)
      .catch(() => setErroProcedimentos('Não foi possível carregar os procedimentos. Tente novamente.'));
  }, []);

  function alternarProcedimento(id: string) {
    setProcedimentoIds((selecionados) =>
      selecionados.includes(id) ? selecionados.filter((item) => item !== id) : [...selecionados, id],
    );
  }

  async function selecionarFoto(file?: File) {
    if (!file) return;
    setErroFoto(null);
    try {
      setFotoPerfil(await prepararFoto(file));
    } catch (error) {
      setErroFoto(error instanceof Error ? error.message : 'Não foi possível carregar a foto.');
    } finally {
      if (inputFotoRef.current) inputFotoRef.current.value = '';
    }
  }

  function soltarFoto(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setArrastandoFoto(false);
    void selecionarFoto(event.dataTransfer.files[0]);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTentouEnviar(true);
    const faltando = !nome.trim() || !email.trim() || !cro.trim() || !repasse.trim() || procedimentoIds.length === 0;
    if (faltando) {
      setAviso('Preencha os campos obrigatórios');
      return;
    }
    if (!EMAIL_VALIDO.test(email.trim())) {
      setAviso('Formato de e-mail inválido.');
      return;
    }
    const valorRepasse = Number(repasse.trim().replace(',', '.'));
    if (!Number.isFinite(valorRepasse) || valorRepasse < 0 || valorRepasse > 100) {
      setAviso('O acordo de repasse deve ser um percentual entre 0 e 100.');
      return;
    }
    setAviso(null);
    onSubmit({
      nome: nome.trim(),
      email: email.trim(),
      cro: cro.trim(),
      especialidade: especialidade.trim(),
      observacoes: observacoes.trim(),
      fotoPerfil,
      porcentagemRepasse: valorRepasse,
      procedimentoIds,
    });
  }

  const erro = aviso ?? erroServidor;
  const obrigatorio = !somenteLeitura && <span className="req" aria-hidden="true"> *</span>;

  return (
    <>
      {erro && (
        <div className="proc-alert centered" role="alert">
          <AlertIcon className="proc-alert-icon" />
          <span>{erro}</span>
          <AlertIcon className="proc-alert-icon" />
        </div>
      )}

      <form className={'proc-card dentist-form' + (somenteLeitura ? '' : ' editavel')} onSubmit={handleSubmit} noValidate>
        <fieldset disabled={enviando}>
          <h3 className="dentist-subheading">Identificação</h3>
          <div className="dentist-fields-grid">
            <div className="proc-field">
              <label htmlFor="dentista-nome">Nome{obrigatorio}</label>
              <input
                id="dentista-nome"
                value={nome}
                onChange={(event) => setNome(event.target.value)}
                placeholder="Digite o nome completo"
                readOnly={somenteLeitura}
                aria-required={!somenteLeitura}
                aria-invalid={tentouEnviar && !nome.trim()}
                maxLength={120}
              />
            </div>
            <div className="proc-field">
              <label htmlFor="dentista-email">E-mail{obrigatorio}</label>
              <input
                id="dentista-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Digite o e-mail do profissional"
                readOnly={somenteLeitura}
                aria-required={!somenteLeitura}
                aria-invalid={tentouEnviar && (!email.trim() || !EMAIL_VALIDO.test(email.trim()))}
                maxLength={254}
              />
            </div>
            <div className="proc-field">
              <label htmlFor="dentista-cro">CRO{obrigatorio}</label>
              <input
                id="dentista-cro"
                value={cro}
                onChange={(event) => setCro(event.target.value)}
                placeholder="Número do CRO e estado"
                readOnly={somenteLeitura}
                aria-required={!somenteLeitura}
                aria-invalid={tentouEnviar && !cro.trim()}
                maxLength={40}
              />
            </div>
            <div className="proc-field">
              <label htmlFor="dentista-especialidade">Especialidade</label>
              <input
                id="dentista-especialidade"
                value={especialidade}
                onChange={(event) => setEspecialidade(event.target.value)}
                placeholder="Informe a especialidade"
                readOnly={somenteLeitura}
                maxLength={120}
              />
            </div>
          </div>

          <div className="dentist-photo-field">
            <span className="dentist-photo-label">Foto de perfil</span>
            <label
              className={'dentist-photo-dropzone' + (arrastandoFoto ? ' dragging' : '') + (somenteLeitura ? ' readonly' : '')}
              htmlFor="dentista-foto"
              onDragOver={(event) => {
                event.preventDefault();
                if (!somenteLeitura) setArrastandoFoto(true);
              }}
              onDragLeave={() => setArrastandoFoto(false)}
              onDrop={soltarFoto}
            >
              {fotoPerfil ? (
                <img src={fotoPerfil} alt="Pré-visualização da foto do dentista" className="dentist-photo-preview" />
              ) : (
                <span className="dentist-photo-prompt">
                  <span className="dentist-photo-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z" />
                      <circle cx="12" cy="13" r="3.5" />
                    </svg>
                  </span>
                  <span>{somenteLeitura ? 'Nenhuma foto cadastrada' : 'Arraste a foto aqui'}</span>
                  {!somenteLeitura && <small>ou clique para selecionar</small>}
                </span>
              )}
              {!somenteLeitura && (
                <input
                  ref={inputFotoRef}
                  id="dentista-foto"
                  type="file"
                  accept="image/*"
                  className="dentist-photo-input"
                  onChange={(event) => void selecionarFoto(event.target.files?.[0])}
                />
              )}
            </label>
            {!somenteLeitura && (
              <div className="dentist-photo-actions">
                <span>Imagem redimensionada para o perfil. Máximo: 5 MB.</span>
                {fotoPerfil && (
                  <button type="button" className="dentist-photo-remove" onClick={() => setFotoPerfil(null)}>
                    Remover foto
                  </button>
                )}
              </div>
            )}
            {erroFoto && <p className="dentist-inline-error" role="alert">{erroFoto}</p>}
          </div>

          <h3 className="dentist-subheading">Configurações</h3>
          <div className="proc-field">
            <label htmlFor="dentista-repasse">Acordo de repasse (%) {obrigatorio}</label>
            <input
              id="dentista-repasse"
              inputMode="decimal"
              value={repasse}
              onChange={(event) => setRepasse(event.target.value)}
              placeholder="Informe o percentual de repasse"
              readOnly={somenteLeitura}
              aria-required={!somenteLeitura}
              aria-invalid={tentouEnviar && !repasse.trim()}
            />
          </div>

          <div className="proc-field">
            <label htmlFor="dentista-observacoes">Observações</label>
            <textarea
              id="dentista-observacoes"
              rows={3}
              value={observacoes}
              onChange={(event) => setObservacoes(event.target.value)}
              placeholder="Informações adicionais"
              readOnly={somenteLeitura}
              maxLength={1000}
            />
          </div>

          <div className="dentist-procedures">
            <div className="dentist-procedures-heading">
              <h3 className="dentist-subheading">Procedimentos que o profissional realiza{obrigatorio}</h3>
              {!somenteLeitura && (
                <span>
                  {procedimentoIds.length} selecionado(s) · marque os procedimentos realizados pelo dentista
                </span>
              )}
            </div>
            {erroProcedimentos && <p className="dentist-inline-error" role="alert">{erroProcedimentos}</p>}
            {!erroProcedimentos && procedimentos.every((procedimento) => !procedimento.ativo) && (
              <p className="dentist-inline-hint">Nenhum procedimento ativo disponível para vincular.</p>
            )}
            <ul className="dentist-procedure-list">
              {[...procedimentos]
                .sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome, 'pt-BR'))
                .map((procedimento) => (
                  <li key={procedimento.id}>
                    <label>
                      <span>
                        {procedimento.nome}
                        {!procedimento.ativo && <span className="badge-off dentist-procedure-off">Desativado</span>}
                      </span>
                      {!somenteLeitura && (
                        <span className="dentist-procedure-check">
                          Vincular ao dentista
                          <input
                            type="checkbox"
                            checked={procedimentoIds.includes(procedimento.id)}
                            disabled={!procedimento.ativo}
                            onChange={() => alternarProcedimento(procedimento.id)}
                          />
                        </span>
                      )}
                      {somenteLeitura && procedimentoIds.includes(procedimento.id) && (
                        <span className="dentist-procedure-selected">Vinculado</span>
                      )}
                    </label>
                  </li>
                ))}
            </ul>
          </div>

          {!somenteLeitura && (
            <div className="proc-form-actions dentist-form-actions">
              {onCancelar && (
                <button type="button" className="btn-secondary" onClick={onCancelar}>
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                className="proc-btn"
                disabled={enviando || Boolean(erroProcedimentos)}
              >
                {enviando ? 'Salvando…' : submitLabel}
              </button>
            </div>
          )}
        </fieldset>
      </form>
    </>
  );
}
