import { describe, expect, it } from 'vitest';
import { maskCpf } from './mask-cpf.js';

describe('maskCpf', () => {
  it('mascara os três primeiros e os dois últimos dígitos', () => {
    expect(maskCpf('111.222.333-44')).toBe('***.222.333-**');
  });

  it('mascara CPF sem pontuação', () => {
    expect(maskCpf('11122233344')).toBe('***.222.333-**');
  });

  it('retorna o valor original quando não possui 11 dígitos', () => {
    expect(maskCpf('123')).toBe('123');
  });
});
