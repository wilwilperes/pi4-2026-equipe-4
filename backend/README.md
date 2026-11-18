# Backend

## Tecnologias

| Tecnologia | Função |
|---|---|
| [NestJS](https://nestjs.com/) | Framework principal para construção da API (módulos, controllers, services, DI). |
| [TypeScript](https://www.typescriptlang.org/) | Linguagem utilizada no backend. |
| [Prisma ORM](https://www.prisma.io/) | ORM para acesso e modelagem do banco de dados MongoDB. |
| [MongoDB](https://www.mongodb.com/) | Banco de dados NoSQL utilizado pela aplicação. |
| [Express](https://expressjs.com/) | Plataforma HTTP utilizada pelo NestJS (`@nestjs/platform-express`). |
| [Passport](https://www.passportjs.org/) / [passport-jwt](https://github.com/mikenicholson/passport-jwt) | Autenticação e autorização via JWT. |
| [@nestjs/jwt](https://docs.nestjs.com/security/authentication) | Geração e validação de tokens JWT. |
| [bcrypt](https://github.com/kelektiv/node.bcrypt.js) | Hashing de senhas. |
| [class-validator](https://github.com/typestack/class-validator) / [class-transformer](https://github.com/typestack/class-transformer) | Validação e transformação de DTOs. |
| [@nestjs/swagger](https://docs.nestjs.com/openapi/introduction) | Documentação da API com Swagger/OpenAPI. |
| [@nestjs/config](https://docs.nestjs.com/techniques/configuration) | Gerenciamento de variáveis de ambiente. |
| [BullMQ](https://docs.bullmq.io/) / [@nestjs/bullmq](https://docs.nestjs.com/techniques/queues) | Filas e processamento assíncrono (jobs). |
| [ioredis](https://github.com/luin/ioredis) | Cliente Redis utilizado pelo BullMQ. |
| [Nodemailer](https://nodemailer.com/) | Envio de e-mails (SMTP). |
| [dotenv](https://github.com/motdotla/dotenv) | Carregamento de variáveis de ambiente. |
| [RxJS](https://rxjs.dev/) | Programação reativa utilizada pelo NestJS. |
| [Vitest](https://vitest.dev/) | Testes unitários e e2e. |
| [oxlint](https://oxc.rs/) | Linting. |
| [Prettier](https://prettier.io/) | Formatação de código. |
| [tsx](https://tsx.is/) | Execução de arquivos TypeScript em tempo de execução (seeds/cleanups). |
| [Nest CLI](https://docs.nestjs.com/cli/overview) | Build, desenvolvimento e deploy da aplicação NestJS. |

## Executando localmente

### Configurando e Inicializando
```bash
# 1) Instalar dependências
npm install

# 2) Configurar variáveis de ambiente
cp .env.example .env

# 3) Gerar cliente Prisma
npx prisma generate

# 4) Subir aplicação em modo dev
npm run start:dev
```

### Comandos Úteis

| Comando | Descrição |
|---|---|
| `npm run start` | Inicia a API |
| `npm run start:dev` | Inicia a API em modo desenvolvimento com watch |
| `npm run start:debug` | Inicia a API em modo debug com watch |
| `npm run start:prod` | Inicia a API em modo produção (`node dist/main`) |
| `npm run build` | Compila a aplicação com `nest build` |
| `npm run lint` | Executa o lint com `oxlint` |
| `npm run format` | Formata os arquivos com `prettier` |
| `npm run test` | Executa os testes unitários com `vitest` |
| `npm run test:watch` | Executa os testes em modo watch |
| `npm run test:cov` | Executa os testes com cobertura |
| `npm run test:debug` | Executa os testes em modo debug |
| `npm run test:e2e` | Executa os testes e2e |
| `npm run deploy` | Executa o deploy com NestJS CLI |

### Executando as Seeds

| Seed | Comando | O que é subido |
|---|---|---|
| `admin` | `npm run seed:admin` | Usuário administrador com base em `ADMIN_NOME`, `ADMIN_EMAIL` e `ADMIN_SENHA`. Caso já exista, não é sobrescrito. |
| `users` | `npm run seed:users` | Usuários de teste `U01`-`U10` (funções `ADMIN`/`ATENDENTE`), com alguns inativos. Utiliza hashes pré-definidos e senha padrão `integrare123`. |
| `procedures` | `npm run seed:procedures` | Procedimentos `PROC01`-`PROC10` com nome, descrição, `valorBase` e status `ativo`. |
| `patients` | `npm run seed:patients` | Pacientes de teste para utilização nos atendimentos. |
| `professionals` | `npm run seed:professionals` | Profissionais, especialidades, CRO, dados bancários e contratos por procedimento (`porcentagemPadrao` e `porcentagemComInsumoClinica`). |
| `appointments` | `npm run seed:appointments` | `servicos_realizados` com snapshots de paciente e procedimento, dados de pagamento, regra aplicada, financeiro calculado e status de repasse. |
| `all` | `npm run seed:all` | Executa todos os seeds na ordem: `admin` → `users` → `procedures` → `patients` → `professionals` → `appointments`. |

### Limpando as Seeds

| Cleanup | Comando | O que é removido |
|---|---|---|
| `admin` | `npm run cleanup:admin` | Usuário com o e-mail definido em `ADMIN_EMAIL`. |
| `users` | `npm run cleanup:users` | Usuários de teste populados pelos seeds. |
| `procedures` | `npm run cleanup:procedures` | Procedimentos de teste populados pelos seeds. |
| `patients` | `npm run cleanup:patients` | Pacientes de teste populados pelos seeds. |
| `professionals` | `npm run cleanup:professionals` | Profissionais de teste populados pelos seeds. |
| `appointments` | `npm run cleanup:appointments` | Registros de `servicos_realizados` populados pelos seeds. |
| `all` | `npm run cleanup:all` | Remove tudo na ordem inversa: `appointments` → `professionals` → `patients` → `procedures` → `users` → `admin`. |

## Executando via Docker

### Configurando e Inicializando os Conteineres

Na raiz do projeto:

```bash
# 1) Configurar variáveis de ambiente
cp backend/.env.example backend/.env

# 2) Subir apenas os containers necessários para o backend
docker compose up -d db db-init redis backend

# 3) Gerar o Prisma Client dentro do container
docker compose exec backend npx prisma generate
```

### Comandos Úteis

| Comando | Descrição |
|---|---|
| `docker compose ps` | Lista os containers em execução |
| `docker compose logs -f backend` | Exibe os logs do backend em tempo real |
| `docker compose restart backend` | Reinicia o container do backend |
| `docker compose stop backend db redis db-init` | Para os containers relacionados ao backend |
| `docker compose down` | Para e remove todos os containers |
| `docker compose exec backend bash` | Acessa o shell dentro do container do backend |
| `docker compose exec backend npx prisma studio` | Abre o Prisma Studio dentro do container |
| `docker compose exec backend npx prisma generate` | Gera o Prisma Client dentro do container |

### Executando as Seeds

| Seed | Comando | O que é subido |
|---|---|---|
| `admin` | `docker compose exec backend npm run seed:admin` | Usuário administrador com base em `ADMIN_NOME`, `ADMIN_EMAIL` e `ADMIN_SENHA`. Caso já exista, não é sobrescrito. |
| `users` | `docker compose exec backend npm run seed:users` | Usuários de teste `U01`-`U10` (funções `ADMIN`/`ATENDENTE`), com alguns inativos. Utiliza hashes pré-definidos e senha padrão `integrare123`. |
| `procedures` | `docker compose exec backend npm run seed:procedures` | Procedimentos `PROC01`-`PROC10` com nome, descrição, `valorBase` e status `ativo`. |
| `patients` | `docker compose exec backend npm run seed:patients` | Pacientes de teste para utilização nos atendimentos. |
| `professionals` | `docker compose exec backend npm run seed:professionals` | Profissionais, especialidades, CRO, dados bancários e contratos por procedimento (`porcentagemPadrao` e `porcentagemComInsumoClinica`). |
| `appointments` | `docker compose exec backend npm run seed:appointments` | `servicos_realizados` com snapshots de paciente e procedimento, dados de pagamento, regra aplicada, financeiro calculado e status de repasse. |
| `all` | `docker compose exec backend npm run seed:all` | Executa todos os seeds na ordem: `admin` → `users` → `procedures` → `patients` → `professionals` → `appointments`. |

### Limpando as Seeds

| Cleanup | Comando | O que é removido |
|---|---|---|
| `admin` | `docker compose exec backend npm run cleanup:admin` | Usuário com o e-mail definido em `ADMIN_EMAIL`. |
| `users` | `docker compose exec backend npm run cleanup:users` | Usuários de teste populados pelos seeds. |
| `procedures` | `docker compose exec backend npm run cleanup:procedures` | Procedimentos de teste populados pelos seeds. |
| `patients` | `docker compose exec backend npm run cleanup:patients` | Pacientes de teste populados pelos seeds. |
| `professionals` | `docker compose exec backend npm run cleanup:professionals` | Profissionais de teste populados pelos seeds. |
| `appointments` | `docker compose exec backend npm run cleanup:appointments` | Registros de `servicos_realizados` populados pelos seeds. |
| `all` | `docker compose exec backend npm run cleanup:all` | Remove tudo na ordem inversa: `appointments` → `professionals` → `patients` → `procedures` → `users` → `admin`. |

