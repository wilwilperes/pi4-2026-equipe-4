import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { temEmailValido } from '../services/relatorios';
import type { Profissional } from '../types';
import { AlertIcon, CloseIcon, SearchIcon } from './icons';

const MAX_SUGESTOES = 8;

function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

interface DentistaSeletorProps {
  id: string;
  dentistas: Profissional[];
  selecionados: string[];
  carregando?: boolean;
  desabilitado?: boolean;
  onChange: (ids: string[]) => void;
}

export default function DentistaSeletor({
  id,
  dentistas,
  selecionados,
  carregando = false,
  desabilitado = false,
  onChange,
}: DentistaSeletorProps) {
  const listaId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState(false);
  const [destaque, setDestaque] = useState(0);

  const porId = useMemo(() => new Map(dentistas.map((d) => [d.id, d])), [dentistas]);
  const escolhidos = selecionados.map((sid) => porId.get(sid)).filter((d): d is Profissional => Boolean(d));

  const sugestoes = useMemo(() => {
    const termo = normalizar(busca);
    return dentistas
      .filter((d) => !selecionados.includes(d.id))
      .filter((d) => !termo || normalizar(d.nome).includes(termo) || normalizar(d.cro ?? '').includes(termo))
      .slice(0, MAX_SUGESTOES);
  }, [dentistas, selecionados, busca]);

  const indiceDestaque = Math.min(destaque, Math.max(sugestoes.length - 1, 0));

  function adicionar(dentista: Profissional) {
    onChange([...selecionados, dentista.id]);
    setBusca('');
    setDestaque(0);
    inputRef.current?.focus();
  }

  function remover(dentistaId: string) {
    onChange(selecionados.filter((sid) => sid !== dentistaId));
    inputRef.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAberto(true);
      setDestaque((i) => Math.min(i + 1, sugestoes.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setDestaque((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (aberto && sugestoes[indiceDestaque]) {
        e.preventDefault();
        adicionar(sugestoes[indiceDestaque]);
      }
    } else if (e.key === 'Escape') {
      setAberto(false);
    } else if (e.key === 'Backspace' && !busca && selecionados.length > 0) {
      remover(selecionados[selecionados.length - 1]);
    }
  }

  const mostrarLista = aberto && !desabilitado && !carregando;

  return (
    <div className={'dentista-seletor' + (desabilitado ? ' desabilitado' : '')}>
      <div className="dentista-seletor-campo" onClick={() => inputRef.current?.focus()}>
        <SearchIcon className="dentista-seletor-icone" />
        {escolhidos.map((d) => {
          const semEmail = !temEmailValido(d.email);
          return (
            <span key={d.id} className={'dentista-chip' + (semEmail ? ' sem-email' : '')}>
              {semEmail && <AlertIcon />}
              {d.nome}
              {semEmail && <span className="sr-only"> (sem e-mail cadastrado)</span>}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  remover(d.id);
                }}
                disabled={desabilitado}
                aria-label={`Remover ${d.nome}`}
              >
                <CloseIcon />
              </button>
            </span>
          );
        })}
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-expanded={mostrarLista}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={mostrarLista && sugestoes[indiceDestaque] ? `${listaId}-${sugestoes[indiceDestaque].id}` : undefined}
          placeholder={
            carregando
              ? 'Carregando dentistas…'
              : escolhidos.length > 0
                ? 'Adicionar outro dentista'
                : 'Digite o nome do dentista'
          }
          value={busca}
          disabled={desabilitado || carregando}
          onChange={(e) => {
            setBusca(e.target.value);
            setAberto(true);
            setDestaque(0);
          }}
          onFocus={() => setAberto(true)}
          onBlur={() => setAberto(false)}
          onKeyDown={onKeyDown}
        />
      </div>

      {mostrarLista && (
        <ul id={listaId} className="dentista-seletor-lista" role="listbox">
          {sugestoes.length === 0 && (
            <li className="dentista-seletor-vazio" role="presentation">
              {busca ? 'Nenhum dentista ativo encontrado' : 'Todos os dentistas já foram selecionados'}
            </li>
          )}
          {sugestoes.map((d, i) => {
            const semEmail = !temEmailValido(d.email);
            return (
              <li
                key={d.id}
                id={`${listaId}-${d.id}`}
                role="option"
                aria-selected={i === indiceDestaque}
                className={i === indiceDestaque ? 'ativo' : undefined}
                onMouseDown={(e) => {
                  e.preventDefault();
                  adicionar(d);
                }}
                onMouseEnter={() => setDestaque(i)}
              >
                <span className="dentista-seletor-nome">{d.nome}</span>
                {semEmail ? (
                  <span className="dentista-seletor-sem-email">
                    <AlertIcon /> Sem e-mail cadastrado
                  </span>
                ) : (
                  <span className="dentista-seletor-email">{d.email}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
