import type { ReactNode } from 'react';
import { AlertIcon } from './icons';

export function AlertaErro({ mensagem, onTentarNovamente }: { mensagem: string; onTentarNovamente?: () => void }) {
  return (
    <div className="proc-alert" role="alert">
      <AlertIcon className="proc-alert-icon" />
      <span>{mensagem}</span>
      {onTentarNovamente && (
        <button type="button" className="proc-link-btn" onClick={onTentarNovamente}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}

export function LinhasCarregando({ colunas, linhas = 4 }: { colunas: number; linhas?: number }) {
  return (
    <>
      {Array.from({ length: linhas }, (_, linha) => (
        <tr key={linha} className="table-skeleton-row" aria-hidden="true">
          {Array.from({ length: colunas }, (_, coluna) => (
            <td key={coluna}>
              <span className="skeleton-bar cell" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function LinhaErro({
  colunas,
  titulo,
  mensagem,
  onTentarNovamente,
}: {
  colunas: number;
  titulo: string;
  mensagem: string;
  onTentarNovamente: () => void;
}) {
  return (
    <LinhaVazia colunas={colunas} icone={<AlertIcon />} titulo={titulo} descricao={mensagem}>
      <button type="button" className="proc-btn table-empty-btn" onClick={onTentarNovamente}>
        Tentar novamente
      </button>
    </LinhaVazia>
  );
}

export function LinhaVazia({
  colunas,
  icone,
  titulo,
  descricao,
  children,
}: {
  colunas: number;
  icone: ReactNode;
  titulo: string;
  descricao: string;
  children?: ReactNode;
}) {
  return (
    <tr className="table-empty-row">
      <td colSpan={colunas}>
        <div className="table-empty">
          <span className="proc-empty-icon">{icone}</span>
          <h3>{titulo}</h3>
          <p>{descricao}</p>
          {children}
        </div>
      </td>
    </tr>
  );
}
