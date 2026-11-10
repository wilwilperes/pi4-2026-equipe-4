import { useEffect, useRef, type ReactNode } from 'react';
import { AlertIcon, CheckCircleIcon, CloseIcon } from './icons';

interface ResultDialogProps {
  aberto: boolean;
  tipo: 'sucesso' | 'erro';
  titulo: string;
  children: ReactNode;
  acoes: ReactNode;
  onFechar: () => void;
}

export default function ResultDialog({ aberto, tipo, titulo, children, acoes, onFechar }: ResultDialogProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const anterior = document.activeElement as HTMLElement | null;
    modalRef.current?.querySelector<HTMLElement>('.modal-actions [data-principal]')?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      if (anterior?.isConnected) anterior.focus();
    };
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onFechar();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [aberto, onFechar]);

  if (!aberto) return null;

  return (
    <div className="modal-backdrop" onMouseDown={onFechar}>
      <div
        ref={modalRef}
        className={'modal result-modal ' + tipo}
        role={tipo === 'erro' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby="result-titulo"
        aria-describedby="result-texto"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <button type="button" className="result-close" onClick={onFechar} aria-label="Fechar">
          <CloseIcon />
        </button>
        <span className={'modal-icon ' + tipo}>{tipo === 'sucesso' ? <CheckCircleIcon /> : <AlertIcon />}</span>
        <h2 id="result-titulo" className="modal-title">
          {titulo}
        </h2>
        <div id="result-texto" className="modal-text">
          {children}
        </div>
        <div className="modal-actions">{acoes}</div>
      </div>
    </div>
  );
}
