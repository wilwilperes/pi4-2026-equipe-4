import { useState } from 'react';
import { urlArquivo } from '../services/api';

interface ProfilePhotoProps {
  nome: string;
  fotoUrl?: string | null;
  previewUrl?: string | null;
  className?: string;
}

function ProfileImage({ src, nome }: { src: string; nome: string }) {
  const [erroImagem, setErroImagem] = useState(false);

  if (erroImagem) {
    const inicial = nome.trim().charAt(0).toLocaleUpperCase('pt-BR') || '?';
    return <span role="img" aria-label={`Foto de ${nome} não disponível`}>{inicial}</span>;
  }

  return <img src={src} alt={`Foto de ${nome}`} onError={() => setErroImagem(true)} />;
}

export default function ProfilePhoto({
  nome,
  fotoUrl,
  previewUrl,
  className = '',
}: ProfilePhotoProps) {
  const origem = previewUrl ?? (fotoUrl ? urlArquivo(fotoUrl) : null);
  const inicial = nome.trim().charAt(0).toLocaleUpperCase('pt-BR') || '?';

  return (
    <span className={`profile-photo ${className}`.trim()}>
      {origem ? (
        <ProfileImage key={origem} src={origem} nome={nome} />
      ) : (
        <span role="img" aria-label={`Foto de ${nome} não disponível`}>
          {inicial}
        </span>
      )}
    </span>
  );
}
