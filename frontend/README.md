# Integrare Crateús — Frontend

Aplicação web da Clínica Integrare, desenvolvida com React, TypeScript e Vite. O frontend usa a API do backend para autenticação, cadastros, atendimentos, repasses e relatórios.

## Requisitos

- Node.js e npm compatíveis com as dependências do projeto.
- Backend disponível para usar as funcionalidades que consultam ou alteram dados.

## Desenvolvimento local

Na pasta `frontend`:

```bash
npm ci
npm run dev
```

O Vite inicia o frontend e, por padrão, encaminha as chamadas de `/api` para `http://localhost:3000`, removendo o prefixo `/api`. Inicie o backend na porta 3000 para testar os fluxos integrados.

Para apontar o frontend a outra API, defina `VITE_API_URL` antes de iniciar ou compilar. Sem essa variável, o endereço-base usado pelo cliente é `/api`.

## Docker Compose

A partir da raiz do repositório:

```bash
docker compose up --build
```

O frontend fica disponível em [http://localhost:5173](http://localhost:5173). O Compose também inicia backend, MongoDB e Redis.

**Configuração da API no Docker:** o frontend servido pelo Nginx usa a regra de `frontend/nginx.conf`, que atualmente encaminha `/api/` para a API hospedada no Render. Para usar o backend local do Compose, ajuste o destino do proxy para o serviço `backend` na rede Docker (porta 3000). Essa configuração é independente do proxy usado pelo Vite em desenvolvimento.

## Funcionalidades

- Login, encerramento de sessão e recuperação de senha.
- Painel financeiro e registro de atendimentos, com consulta do cálculo de repasse.
- Consulta de repasses pendentes, histórico e detalhes de serviços.
- Relatórios por período e envio de relatórios por e-mail.
- Cadastro e consulta de pacientes, dentistas, procedimentos e usuários, com ações condicionadas ao perfil.
- Interface de auditoria com filtros e paginação.

## Observações sobre os dados

- A tela de auditoria usa registros fictícios de demonstração; a tela informa que não consulta a API de auditoria.
- O indicador “Valores a receber” do painel não está disponível na API atual.
- O formulário de registro solicita valor bruto e desconto; não possui um campo explícito para registrar pagamento parcial.
- Não há credenciais de teste fixas no frontend. É necessário usar uma conta válida da API.

## Estrutura principal

```text
src/
  components/       # Layout, rotas protegidas, diálogos e estados de tela
  context/          # Autenticação e notificações
  pages/            # Login, operações, relatórios e cadastros
  services/         # Cliente HTTP e integração por domínio
  App.tsx           # Rotas da aplicação
  types.ts          # Tipos compartilhados
```
