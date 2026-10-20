import type { ReactNode } from 'react';

interface IconButtonProps {
  label: string;
  children: ReactNode;
  onClick?: () => void;
  indisponivel?: string;
  size?: 'md' | 'lg';
  ativo?: boolean;
}

export default function IconButton({ label, children, onClick, indisponivel, size = 'md', ativo }: IconButtonProps) {
  return (
    <button
      type="button"
      className={`icon-btn icon-btn-${size}` + (ativo ? ' active' : '')}
      aria-pressed={ativo}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      disabled={Boolean(indisponivel)}
      aria-label={indisponivel ? `${label} (${indisponivel})` : label}
      title={indisponivel ?? label}
    >
      {children}
    </button>
  );
}
