import type { Procedimento } from '../types';

export const PROCEDIMENTOS_SEED: Procedimento[] = [
  { id: '670000000000000000000010', nome: 'Aplicação Tópica de Flúor', descricao: 'Procedimento preventivo descontinuado', valorBase: 80, ativo: false },
  { id: '670000000000000000000005', nome: 'Clareamento Dental', descricao: 'Clareamento a laser em consultório', valorBase: 900, ativo: true },
  { id: '670000000000000000000003', nome: 'Extração Simples', descricao: 'Exodontia convencional de dente permanente', valorBase: 220, ativo: true },
  { id: '670000000000000000000006', nome: 'Implante Dentário', descricao: 'Instalação de implante de titânio unitário', valorBase: 2200, ativo: true },
  { id: '670000000000000000000001', nome: 'Limpeza e Profilaxia', descricao: 'Remoção de tártaro e biofilme', valorBase: 150, ativo: true },
  { id: '670000000000000000000007', nome: 'Manutenção Ortodôntica', descricao: 'Ativação periódica e troca de ligaduras', valorBase: 130, ativo: true },
  { id: '670000000000000000000009', nome: 'Prótese Total Removível', descricao: 'Confecção de prótese acrílica bimaxilar', valorBase: 1600, ativo: true },
  { id: '670000000000000000000008', nome: 'Raspagem Periodontal', descricao: 'Raspagem supra e subgengival por sextante', valorBase: 300, ativo: true },
  { id: '670000000000000000000002', nome: 'Restauração em Resina', descricao: 'Restauração estética direta em resina composta', valorBase: 180, ativo: true },
  { id: '670000000000000000000004', nome: 'Tratamento de Canal', descricao: 'Endodontia mecanizada em molar', valorBase: 850, ativo: true },
];
