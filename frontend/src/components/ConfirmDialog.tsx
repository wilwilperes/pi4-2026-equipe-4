import { useEffect, useRef, type ReactNode } from 'react';
import { AlertIcon, TrashIcon } from './icons';

interface ConfirmDialogProps {
  aberto: boolean;
  titulo: string;
  children: ReactNode;
  confirmarLabel: string;
  processando?: boolean;
  processandoLabel?: string;
  tipo?: 'exclusao' | 'aviso';
  onConfirmar: () => void;
  onCancelar: () => void;
}

export default function ConfirmDialog({
  aberto,
  titulo,
  children,
  confirmarLabel,
  processando = false,
  processandoLabel = 'Excluindo…',
  tipo = 'exclusao',
  onConfirmar,
  onCancelar,
}: ConfirmDialogProps) {
  const cancelarRef = useRef<HTMLButtonElement>(null);
  const anteriorRef = useRef<Element | null>(null);

  useEffect(() => {
    if (!aberto) return;
    anteriorRef.current = document.activeElement;
    cancelarRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      (anteriorRef.current as HTMLElement | null)?.focus?.();
    };
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !processando) onCancelar();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [aberto, processando, onCancelar]);

  if (!aberto) return null;

  return (
    <div className="modal-backdrop" onMouseDown={() => !processando && onCancelar()}>
      <div
        className="modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        aria-describedby="modal-texto"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <span className={'modal-icon' + (tipo === 'aviso' ? ' aviso' : '')}>
          {tipo === 'aviso' ? <AlertIcon /> : <TrashIcon />}
        </span>
        <h2 id="modal-titulo" className="modal-title">
          {titulo}
        </h2>
        <div id="modal-texto" className="modal-text">
          {children}
        </div>
        <div className="modal-actions">
          <button ref={cancelarRef} type="button" className="btn-secondary" onClick={onCancelar} disabled={processando}>
            Cancelar
          </button>
          <button
            type="button"
            className={tipo === 'aviso' ? 'btn-warning' : 'btn-danger'}
            onClick={onConfirmar}
            disabled={processando}
          >
            {processando ? processandoLabel : confirmarLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
