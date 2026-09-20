# Integrare Crateús · Frontend

React + TypeScript (Vite). Entrega da Sprint 1: 3 telas navegáveis com **dados mockados**
(sem backend real ainda): **Login**, **Painel financeiro** e **Registrar serviço**.

## Rodando sem Docker

```bash
npm install
npm run dev
```

## Rodando com Docker

A partir da raiz do repositório:

```bash
docker compose up --build
```

## Login de teste

| E-mail | Senha | Perfil |
|---|---|---|
| admin@integrare.com | integrare123 | Administrador |
| atendente@integrare.com | integrare123 | Atendente |
| ricardo@integrare.com | integrare123 | Médico |
| fernanda@integrare.com | integrare123 | Médico |

O login, o cálculo de repasse e a listagem do painel usam dados fixos em
`src/data/mockData.ts` — não há chamadas de API nesta entrega. A tela "Registrar
serviço" calcula o repasse em tempo real com base nas regras mockadas, mas não
persiste o novo serviço (isso entra quando o backend estiver definido).

## Estrutura

```
src/
  context/AuthContext.tsx     # autenticação mockada (login/logout)
  components/Layout.tsx       # topo + menu lateral, usado pelas telas autenticadas
  components/ProtectedRoute.tsx
  pages/Login.tsx
  pages/Dashboard.tsx
  pages/RegistrarServico.tsx
  data/mockData.ts            # usuários, procedimentos, regras de repasse e serviços de exemplo
  types.ts
```

## Próximos passos (fora do escopo desta entrega)

- Trocar os dados mockados por chamadas reais a uma API/backend.
- Persistir o serviço registrado.
- Demais telas do documento de requisitos (usuários, procedimentos, regras de
  repasse, repasses pendentes, histórico, relatório, auditoria).

## Expandindo a configuração do ESLint

Consulte `eslint.config.js` para as regras já habilitadas (React Hooks, React
Refresh e TypeScript). Para regras type-aware mais estritas, veja a
[documentação do typescript-eslint](https://typescript-eslint.io/getting-started/).
