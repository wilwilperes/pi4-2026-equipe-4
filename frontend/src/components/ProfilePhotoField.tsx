import { useEffect, useId, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { CameraIcon } from './icons';
import ProfilePhoto from './ProfilePhoto';

interface ProfilePhotoFieldProps {
  nome: string;
  fotoUrl?: string | null;
  arquivo: File | null;
  removerFoto: boolean;
  somenteLeitura?: boolean;
  onArquivoChange: (arquivo: File | null) => void;
  onRemoverFotoChange: (remover: boolean) => void;
}

const TAMANHO_MAXIMO = 5 * 1024 * 1024;
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp'];

export default function ProfilePhotoField({
  nome,
  fotoUrl,
  arquivo,
  removerFoto,
  somenteLeitura = false,
  onArquivoChange,
  onRemoverFotoChange,
}: ProfilePhotoFieldProps) {
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const previewRef = useRef<string | null>(null);
  const inputId = useId();

  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  function limparPreview() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreviewUrl(null);
  }

  function processarArquivo(selecionado: File | null) {
    if (!selecionado) return;
    setErroArquivo(null);

    if (!TIPOS_PERMITIDOS.includes(selecionado.type)) {
      setErroArquivo('Selecione uma imagem JPEG, PNG ou WEBP.');
      return;
    }
    if (selecionado.size > TAMANHO_MAXIMO) {
      setErroArquivo('A imagem deve ter no máximo 5 MB.');
      return;
    }

    onArquivoChange(selecionado);
    onRemoverFotoChange(false);
    limparPreview();
    const url = URL.createObjectURL(selecionado);
    previewRef.current = url;
    setPreviewUrl(url);
  }

  function selecionarArquivo(event: ChangeEvent<HTMLInputElement>) {
    const selecionado = event.currentTarget.files?.[0] ?? null;
    event.currentTarget.value = '';
    processarArquivo(selecionado);
  }

  function soltarArquivo(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setArrastando(false);
    processarArquivo(event.dataTransfer.files[0] ?? null);
  }

  function limparSelecao() {
    onArquivoChange(null);
    limparPreview();
  }

  return (
    <div className={'profile-photo-field' + (somenteLeitura ? ' readonly' : '')}>
      {somenteLeitura ? (
        <>
          <span className="profile-photo-field-label">Foto de perfil</span>
          <ProfilePhoto nome={nome} fotoUrl={fotoUrl} className="profile-photo-form" />
        </>
      ) : (
        <div className="profile-photo-editor">
          <span className="profile-photo-field-label">Foto de perfil</span>
          <label
            htmlFor={inputId}
            className={'profile-photo-dropzone' + (arrastando ? ' arrastando' : '')}
            onDragOver={(event) => {
              event.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={soltarArquivo}
          >
            <input
              id={inputId}
              className="profile-photo-input"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={selecionarArquivo}
            />
            {previewUrl || (fotoUrl && !removerFoto) ? (
              <span className="profile-photo-selection">
                <ProfilePhoto
                  nome={nome}
                  fotoUrl={removerFoto ? null : fotoUrl}
                  previewUrl={previewUrl}
                  className="profile-photo-dropzone-avatar"
                />
                <span className="profile-photo-selection-text">
                  <strong>{arquivo?.name ?? 'Foto atual'}</strong>
                  <small>Arraste uma nova foto ou clique para selecionar</small>
                </span>
              </span>
            ) : (
              <span className="profile-photo-prompt">
                <span className="profile-photo-camera"><CameraIcon /></span>
                <span className="profile-photo-prompt-text">
                  <strong>{removerFoto ? 'A foto atual será removida' : 'Arraste a foto aqui'}</strong>
                  <small>{removerFoto ? 'ou clique para selecionar outra' : 'ou clique para selecionar'}</small>
                </span>
              </span>
            )}
          </label>
          <div className="profile-photo-actions">
            <small>Imagem de até 5 MB.</small>
            {arquivo && (
              <button type="button" className="profile-photo-remove" onClick={limparSelecao}>
                Cancelar seleção
              </button>
            )}
            {!arquivo && fotoUrl && (
              <button
                type="button"
                className="profile-photo-remove"
                onClick={() => onRemoverFotoChange(!removerFoto)}
                aria-pressed={removerFoto}
              >
                {removerFoto ? 'Manter foto atual' : 'Remover foto'}
              </button>
            )}
          </div>
          {erroArquivo && <p className="field-error profile-photo-error" role="alert">{erroArquivo}</p>}
        </div>
      )}
    </div>
  );
}
