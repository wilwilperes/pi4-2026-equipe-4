import { SetMetadata } from '@nestjs/common';
import type { Funcao } from '@prisma/client';

export const ROLES_KEY = 'funcoes';

export const Roles = (...funcoes: Funcao[]) => SetMetadata(ROLES_KEY, funcoes);
