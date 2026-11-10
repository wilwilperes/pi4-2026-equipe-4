import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertIcon, CheckCircleIcon, CloseIcon } from '../components/icons';

type ToastTipo = 'sucesso' | 'erro';

interface Toast {
  id: number;
  tipo: ToastTipo;
  mensagem: string;
}

interface ToastContextValue {
  sucesso: (mensagem: string) => void;
  erro: (mensagem: string) => void;
}

const DURACAO_MS = { sucesso: 4000, erro: 7000 };

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const proximoId = useRef(0);

  const fechar = useCallback((id: number) => {
    setToasts((lista) => lista.filter((t) => t.id !== id));
  }, []);

  const mostrar = useCallback(
    (tipo: ToastTipo, mensagem: string) => {
      const id = ++proximoId.current;
      setToasts((lista) =>
        lista.some((t) => t.tipo === tipo && t.mensagem === mensagem)
          ? lista
          : [...lista.slice(-2), { id, tipo, mensagem }],
      );
      window.setTimeout(() => fechar(id), DURACAO_MS[tipo]);
    },
    [fechar],
  );

  const value = useMemo(
    () => ({ sucesso: (m: string) => mostrar('sucesso', m), erro: (m: string) => mostrar('erro', m) }),
    [mostrar],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tipo}`} role={t.tipo === 'erro' ? 'alert' : 'status'}>
            {t.tipo === 'sucesso' ? <CheckCircleIcon className="toast-icon" /> : <AlertIcon className="toast-icon" />}
            <span className="toast-msg">{t.mensagem}</span>
            <button type="button" className="toast-close" onClick={() => fechar(t.id)} aria-label="Fechar aviso">
              <CloseIcon />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
