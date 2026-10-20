import type { Usuario } from '../types';

export const USUARIOS_SEED: Usuario[] = [
  { id: '650000000000000000000001', nome: 'Administrador Geral', email: 'admin@integrare.com.br', funcoes: ['ADMIN'], ativo: true, criadoEm: '2026-09-01T08:00:00.000Z' },
  { id: '650000000000000000000002', nome: 'Atendente Padrão', email: 'atendente@integrare.com.br', funcoes: ['ATENDENTE'], ativo: true, criadoEm: '2026-09-01T08:30:00.000Z' },
  { id: '650000000000000000000003', nome: 'Lucas Recepção', email: 'lucas@integrare.com.br', funcoes: ['ATENDENTE'], ativo: true, criadoEm: '2026-09-02T08:00:00.000Z' },
  { id: '650000000000000000000004', nome: 'Fernanda Recepção', email: 'fernanda@integrare.com.br', funcoes: ['ATENDENTE'], ativo: true, criadoEm: '2026-09-02T08:15:00.000Z' },
  { id: '650000000000000000000005', nome: 'Inativo Recepção', email: 'inativo.atendente@gmail.com', funcoes: ['ATENDENTE'], ativo: false, criadoEm: '2026-09-03T09:00:00.000Z' },
  { id: '650000000000000000000006', nome: 'Carla Recepção', email: 'carla@integrare.com.br', funcoes: ['ATENDENTE'], ativo: true, criadoEm: '2026-09-03T09:30:00.000Z' },
  { id: '650000000000000000000007', nome: 'Segundo Administrador', email: 'admin2@integrare.com.br', funcoes: ['ADMIN'], ativo: true, criadoEm: '2026-09-04T10:00:00.000Z' },
  { id: '650000000000000000000008', nome: 'Inativo Administrador', email: 'inativo.admin@integrare.com', funcoes: ['ADMIN'], ativo: false, criadoEm: '2026-09-05T11:00:00.000Z' },
  { id: '650000000000000000000009', nome: 'Patricia Recepção', email: 'patricia@integrare.com', funcoes: ['ATENDENTE'], ativo: true, criadoEm: '2026-09-05T11:30:00.000Z' },
  { id: '650000000000000000000010', nome: 'Everton Recepção', email: 'everton@integrare.com', funcoes: ['ATENDENTE'], ativo: true, criadoEm: '2026-09-06T14:00:00.000Z' },
];
