# **Divisão da equipe:**

Requisitos e Design: João Vitor e William\
Backend: Everton, Clebson e Luiz\
Frontend: Laiz e Iara\
QA / Testes: Maria

# Protótipo e Interface

[Clique aqui para acessar o protótipo no Figma](https://www.figma.com/team_invite/redeem/6Mv7eX0FBfZWkkKG0If86a?t=B2jOU8Ow41fmFl7r-21)

# Documentação do projeto — Clínica Integrare Crateús

Índice dos artefatos do Sistema de Gestão Financeira da Clínica Multidisciplinar Integrare Crateús (Projeto Integrador 4 · 2026 · Equipe 4). Os documentos estão na pasta `docs/`; o protótipo está no Figma.

## Por onde começar

1. [Documento de requisitos](docs/DOCUMENTO%20DE%20REQUISITOS%20-%20Cl%C3%ADnica%20Integrare%20-%20Atualizado.pdf): o que o sistema deve fazer.
2. [Casos de uso](docs/Casos%20de%20Uso%20-%20Cl%C3%ADnica%20Integrare%20-%20Sprint%202.pdf): como os atores usam cada requisito.
3. [Modelo ER](docs/Modelo%20ER%20-%20Cl%C3%ADnica%20Integrare%20-%20Sprint%202.pdf): como os dados se organizam.
4. [Mapeamento de rotas](docs/Mapeamento%20de%20Rotas%20API%20-%20Sprint%202.pdf) e [contrato da API](docs/contrato-api.pdf): como o backend expõe os requisitos.
5. [Protótipo](https://www.figma.com/team_invite/redeem/6Mv7eX0FBfZWkkKG0If86a?t=B2jOU8Ow41fmFl7r-21) e [avaliação do protótipo](docs/Avalia%C3%A7%C3%A3o%20de%20Prot%C3%B3tipo.pdf): como a interface foi pensada e avaliada.
6. [Casos de teste](docs/Casos%20de%20Teste.pdf) e [evidências](docs/testes/evidencias/): como cada requisito é verificado.
7. [Matriz de rastreabilidade](docs/Matriz%20de%20Rastreabilidade.pdf) e [matriz de autorização](docs/Matriz%20de%20Autoriza%C3%A7%C3%A3o%20-%20Cl%C3%ADnica%20Integrare.pdf): o que cada requisito cobre no projeto e no código, e quem pode acessar cada tela e rota.

## Requisitos

| Documento | O que contém | Issues | Versão e situação |
| --- | --- | --- | --- |
| [Documento de requisitos](docs/DOCUMENTO%20DE%20REQUISITOS%20-%20Cl%C3%ADnica%20Integrare%20-%20Atualizado.pdf) | Atores e perfis de acesso, prioridades, regras de negócio (RN01 a RN13), requisitos funcionais RF001 a RF015 com fluxos e critérios de aceitação em Dado/Quando/Então, e requisitos não funcionais RNF001 a RNF009 | #6, #20, #21, #22, #23, #52, #53, #68, #70, #71 | Sprint 4; substitui a versão da Sprint 2 e inclui o painel financeiro, o controle do pagamento do paciente, a consulta de auditoria e a recuperação de senha (RF012 a RF015) e as regras de autenticação (RN06 a RN13) |
| [Casos de uso](docs/Casos%20de%20Uso%20-%20Cl%C3%ADnica%20Integrare%20-%20Sprint%202.pdf) | Sete casos de uso em texto (Caso de Uso 01 a 07), cada um com objetivo, atores, pré-condições, fluxo com include/extends, pós-condição e os RFs que cobre | #15 | Sprint 2; não cobre RF012 a RF015 |
| [Modelo ER](docs/Modelo%20ER%20-%20Cl%C3%ADnica%20Integrare%20-%20Sprint%202.pdf) | Diagrama entidade-relacionamento com 9 entidades: Usuário, Dentista, Paciente, Procedimento, Contrato, ServicoRealizado, RegraAplicada, Pagamento e FinanceiroCalculado | #10 | Sprint 2 |
| [Mapeamento de rotas da API](docs/Mapeamento%20de%20Rotas%20API%20-%20Sprint%202.pdf) | Liga cada rota do contrato ao RF correspondente e aponta as rotas desatualizadas e os RFs sem rota | #24 | Sprint 2 |
| [Análise de requisitos](docs/AN%C3%81LISE%20DE%20REQUISITOS.pdf) | Análise da QA sobre clareza, testabilidade e conflitos de cada requisito | #8 | Refere-se à versão da Sprint 1, com a numeração anterior dos RFs; as correções baseadas nas sugestões da QA são tratadas na #22 |
| [Matriz de rastreabilidade](docs/Matriz%20de%20Rastreabilidade.pdf) | Liga cada RF ao caso de uso, à regra de negócio, à tela do protótipo, à rota do contrato e do backend, aos casos de teste e às issues, com a cobertura de cada RF e de cada regra (RN01 a RN13) e as issues agrupadas por assunto | #51, #72, #77 | Sprint 4; atualizada para RF001 a RF015 |
| [Matriz de autorização](docs/Matriz%20de%20Autoriza%C3%A7%C3%A3o%20-%20Cl%C3%ADnica%20Integrare.pdf) | Perfil (Administrador ou Atendente) que pode acessar cada tela e cada rota, com a rota do contrato, a rota implementada e o requisito que fundamenta, mais os critérios de aceitação do RNF001 | #69 | Sprint 4; atualizada para RF001 a RF015 |

## Design e interface

| Documento | O que contém | Issues | Versão e situação |
| --- | --- | --- | --- |
| [Protótipo no Figma](https://www.figma.com/team_invite/redeem/6Mv7eX0FBfZWkkKG0If86a?t=B2jOU8Ow41fmFl7r-21) | Fluxo de navegação, protótipo de alta fidelidade e estados de tela | #7, #25, #26, #27, #49, #50, #73, #74, #75, #76, #83, #87 | Em correção na Sprint 3 |
| [Avaliação do protótipo](docs/Avalia%C3%A7%C3%A3o%20de%20Prot%C3%B3tipo.pdf) | Avaliação da QA por tela e tabela de heurísticas de Nielsen (HN-01 a HN-10) com severidade e sugestão de melhoria | #32 | 03/10/2026 |
| [Stack de interface](docs/Stack_Integrare_Crateus.pdf) | Perfil do sistema e dos dispositivos, stack escolhida (React, TypeScript, Tailwind CSS e Vite) e justificativa | #13 | Cita o médico como usuário; nos requisitos atuais o dentista não acessa o sistema |

## Backend e API

| Documento | O que contém | Issues | Versão e situação |
| --- | --- | --- | --- |
| [Contrato da API](docs/contrato-api.pdf) | 10 rotas com caminho, método, perfis, entrada, saída e erros, mais as convenções gerais (JSON, datas DD/MM/AAAA, formato de erro) | #11 | Usa a numeração anterior dos RFs e o perfil MEDICO; ver o mapeamento de rotas |
| Swagger | Documentação interativa das rotas implementadas, servida pelo backend em `/api` quando ele está em execução | #44 | Gerado pelo código |
| [Carga inicial de dados (seeds)](docs/seeds/identificacao.md) | Especificação da carga inicial (`identificacao.md`) e 11 arquivos CSV, um por entidade: [contrato](docs/seeds/contrato.csv), [dadosBancarios](docs/seeds/dadosBancarios.csv), [financeiroCalculado](docs/seeds/financeiroCalculado.csv), [paciente](docs/seeds/paciente.csv), [pagamento](docs/seeds/pagamento.csv), [procedimento](docs/seeds/procedimento.csv), [profissional](docs/seeds/profissional.csv), [regraAplicada](docs/seeds/regraAplicada.csv), [repasseEstorno](docs/seeds/repasseEstorno.csv), [servicoRealizado](docs/seeds/servicoRealizado.csv), [usuario](docs/seeds/usuario.csv) | #33, #36 | Sprint 2 (03/10/2026) |

## QA e testes

| Documento | O que contém | Issues | Versão e situação |
| --- | --- | --- | --- |
| [Casos de teste](docs/Casos%20de%20Teste.pdf) | Plano com 3 suítes (ST-01 a ST-03) e 17 casos (CT-001 a CT-017), com passos, resultado esperado e campo de execução | #14, #31, #57, #58, #78, #79, #80, #81 | 14/10/2026; alguns casos citam a numeração anterior dos RFs |
| [Evidências de testes](docs/testes/evidencias/descricao.md) | Imagens de evidência ([CT-002](docs/testes/evidencias/CT-002-E1.png) e [CT-004](docs/testes/evidencias/CT-004-E1.png)) dos bugs encontrados | #59, #61 | Em andamento |

## Modelos de issue

| Modelo | Uso |
| --- | --- |
| [Relatório de bug](.github/ISSUE_TEMPLATE/bug_report.md) | Notificar falha ou comportamento incorreto (labels `bug` e `qa`) |
| [História de usuário](.github/ISSUE_TEMPLATE/historia_de_usuario.md) | Especificar funcionalidade com critérios de aceitação |

## Onde encontrar cada identificador

| Identificador | Significado | Documento |
| --- | --- | --- |
| RF001 a RF015 | Requisitos funcionais | [Documento de requisitos](docs/DOCUMENTO%20DE%20REQUISITOS%20-%20Cl%C3%ADnica%20Integrare%20-%20Atualizado.pdf) |
| RNF001 a RNF009 | Requisitos não funcionais | [Documento de requisitos](docs/DOCUMENTO%20DE%20REQUISITOS%20-%20Cl%C3%ADnica%20Integrare%20-%20Atualizado.pdf) |
| RN01 a RN13 | Regras de negócio | [Documento de requisitos](docs/DOCUMENTO%20DE%20REQUISITOS%20-%20Cl%C3%ADnica%20Integrare%20-%20Atualizado.pdf) |
| Caso de Uso 01 a 07 | Casos de uso | [Casos de uso](docs/Casos%20de%20Uso%20-%20Cl%C3%ADnica%20Integrare%20-%20Sprint%202.pdf) |
| Rotas 1 a 10 | Rotas da API | [Mapeamento de rotas](docs/Mapeamento%20de%20Rotas%20API%20-%20Sprint%202.pdf) e [contrato da API](docs/contrato-api.pdf) |
| Entidades | Modelo de dados | [Modelo ER](docs/Modelo%20ER%20-%20Cl%C3%ADnica%20Integrare%20-%20Sprint%202.pdf) |
| ST-01 a ST-03 e CT-001 a CT-017 | Suítes e casos de teste | [Casos de teste](docs/Casos%20de%20Teste.pdf) |
| HN-01 a HN-10 | Problemas de usabilidade (heurísticas de Nielsen) | [Avaliação do protótipo](docs/Avalia%C3%A7%C3%A3o%20de%20Prot%C3%B3tipo.pdf) |
