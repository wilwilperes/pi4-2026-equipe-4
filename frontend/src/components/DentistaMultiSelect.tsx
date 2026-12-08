import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { temEmailValido } from '../services/relatorios';
import type { Profissional } from '../types';
import { AlertIcon } from './icons';

const SEM_FILTRO = 'Todos os dentistas ativos';

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

interface DentistaMultiSelectProps {
  id: string;
  dentistas: Profissional[];
  selecionados: string[];
  carregando?: boolean;
  desabilitado?: boolean;
  onChange: (ids: string[]) => void;
}

/**
 * Campo no mesmo formato do select original, mas que permite escolher vários dentistas:
 * digite para filtrar e clique (ou Enter) para marcar/desmarcar. A lista fica aberta
 * enquanto o campo tiver foco, então dá para marcar vários de uma vez.
 */
export default function DentistaMultiSelect({
  id,
  dentistas,
  selecionados,
  carregando = false,
  desabilitado = false,
  onChange,
}: DentistaMultiSelectProps) {
  const listaId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState(false);
  const [destaque, setDestaque] = useState(0);

  const opcoes = useMemo(() => {
    const termo = normalizar(busca);
    return dentistas.filter(
      (d) => !termo || normalizar(d.nome).includes(termo) || normalizar(d.cro ?? '').includes(termo),
    );
  }, [dentistas, busca]);

  const indiceDestaque = Math.min(destaque, Math.max(opcoes.length - 1, 0));

  function alternar(dentistaId: string) {
    onChange(
      selecionados.includes(dentistaId)
        ? selecionados.filter((sid) => sid !== dentistaId)
        : [...selecionados, dentistaId],
    );
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAberto(true);
      setDestaque((i) => Math.min(i + 1, opcoes.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDestaque((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (aberto && opcoes[indiceDestaque]) {
        e.preventDefault();
        alternar(opcoes[indiceDestaque].id);
      }
    } else if (e.key === 'Escape') {
      setAberto(false);
    } else if (e.key === 'Backspace' && !busca && selecionados.length > 0) {
      onChange(selecionados.slice(0, -1));
    }
  }

  const placeholder = carregando
    ? 'Carregando…'
    : selecionados.length === 0
      ? SEM_FILTRO
      : selecionados.length === 1 ? '1 dentista selecionado' : `${selecionados.length} dentistas selecionados`;
  const mostrarLista = aberto && !desabilitado && !carregando;

  return (
    <div className="dentista-multi">
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-expanded={mostrarLista}
        aria-controls={listaId}
        aria-autocomplete="list"
        aria-activedescendant={
          mostrarLista && opcoes[indiceDestaque] ? `${listaId}-${opcoes[indiceDestaque].id}` : undefined
        }
        placeholder={placeholder}
        value={busca}
        disabled={desabilitado || carregando}
        onChange={(e) => {
          setBusca(e.target.value);
          setAberto(true);
          setDestaque(0);
        }}
        onFocus={() => setAberto(true)}
        onBlur={() => {
          setAberto(false);
          setBusca('');
        }}
        onKeyDown={onKeyDown}
      />
      <span className="dentista-multi-seta" aria-hidden="true" />

      {mostrarLista && (
        <ul id={listaId} className="dentista-multi-lista" role="listbox" aria-multiselectable="true">
          {opcoes.length === 0 && (
            <li className="dentista-multi-vazio" role="presentation">
              Nenhum dentista ativo encontrado
            </li>
          )}
          {opcoes.map((d, i) => {
            const marcado = selecionados.includes(d.id);
            const semEmail = !temEmailValido(d.email);
            return (
              <li
                key={d.id}
                id={`${listaId}-${d.id}`}
                role="option"
                aria-selected={marcado}
                className={[i === indiceDestaque ? 'ativo' : '', marcado ? 'marcado' : ''].join(' ').trim() || undefined}
                onMouseDown={(e) => {
                  e.preventDefault();
                  alternar(d.id);
                }}
                onMouseEnter={() => setDestaque(i)}
              >
                <span className="dentista-multi-check" aria-hidden="true">
                  {marcado ? '✓' : ''}
                </span>
                <span className="dentista-multi-nome">{d.nome}</span>
                {semEmail ? (
                  <span className="dentista-multi-sem-email">
                    <AlertIcon /> Sem e-mail cadastrado
                  </span>
                ) : (
                  <span className="dentista-multi-email">{d.email}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
