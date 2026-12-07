# Relatório da Sessão de Testes e Validação com o Usuário

* **Projeto:** Clínica Integrare Crateús
* **Sprint:** Sprint 5 
* **Cliente:** Maria Gabrielly
* **Responsável QA:** Maria Andrade
* **Data da Sessão:** [24/11/2026]
* **Membros Presentes:** William, Everton e Maria.
* **Ambiente Utilizado:** Ambiente Local (execução em máquina da equipe / localhost, sem deploy externo)

---

## 1. Objetivo da Sessão
Apresentar e validar o fluxo completo da aplicação junto à cliente final por meio de demonstração guiada em ambiente local, verificar a aderência das funcionalidades implementadas às rotinas da Clínica Integrare Crateús, avaliar a usabilidade da interface e coletar retornos para ajustes finais antes da entrega definitiva.

---

## 2. Escopo Apresentado e Avaliado
Durante a sessão, foram demonstrados e validados os seguintes módulos e fluxos:
* **Acesso e Segurança:** Tela de login, controle de perfis (Administrador e Atendente) e logs/registros de auditoria de acesso.
* **Cadastros Base:** Cadastro e listagem de dentistas (nome, e-mail, CRO, especialidade), cadastro de procedimentos e listagem de pacientes.
* **Operação Financeira:** Registro de serviços realizados (com dentista, procedimento, data, forma de pagamento, tipo de paciente particular/convênio, valor bruto e descontos) e cálculo automático de repasse (geral por profissional ou específico por procedimento).
* **Acompanhamento e Relatórios:** Movimentação mensal, repasse mensal e histórico com filtros de pesquisa.

---

## 3. Feedback da Usuária (Usabilidade e Interface)
A avaliação geral da cliente foi **altamente positiva**, com aprovação do fluxo principal do sistema:
* **Pontos Positivos:** A usuária destacou o visual agradável, a organização clara das telas, a facilidade de navegação e a completude da solução frente ao problema manual da clínica.
* **Percepção de Complexidade:** Observou que o sistema ficou ainda mais detalhado do que o imaginado inicialmente (como campos bancários no cadastro do dentista e módulo de auditoria), mas reconheceu que a flexibilidade da ferramenta permite adaptação a diferentes cenários de uso, considerando o módulo de auditoria um bom complemento.
* **Bloqueios:** Não houve travamentos críticos de interface durante a demonstração dos fluxos principais.

---

## 4. Esclarecimentos de Regra de Negócio e Triagem de Retorno

### 4.1. Regra de Negócio Validada: Pagamentos Parciais e Pendentes (Impacto em RF006 / RN02)
* **Observação:** Em tratamentos realizados em etapas, o paciente pode realizar pagamentos parciais ao longo do tempo ou deixar saldo pendente.
* **Comportamento Esperado pela Cliente:** O sistema não deve atuar como um controle de dívidas/inadimplência do paciente, mas o cálculo do repasse profissional deve incidir **exclusivamente sobre o valor efetivamente pago** naquele atendimento/etapa (ex.: se o paciente pagou R$ 200,00, o percentual do dentista incide apenas sobre os R$ 200,00; se pagou R$ 0,00, não gera valor a repassar).
* **Encaminhamento:** Encaminhado para **Requisitos** atualizar a especificação do `RF006` e `RN02` e abrir issue priorizada para ajuste da regra de cálculo.

### 4.2. Nova Solicitação de Funcionalidade: Fechamento Diário Individual por Profissional
* **Observação:** A cliente solicitou uma visualização de fechamento diário individual por dentista para conferência ao final do expediente.
* **Requisitos do Pedido:** Exibir quantidade de atendimentos realizados no dia, valor total gerado e valor líquido a pagar ao profissional, com opção de visualização em tela ou exportação em PDF (sem exigir impressão física).
* **Encaminhamento:** Encaminhado para **Requisitos** avaliar priorização e abertura de issue (relacionada ao `RF009` / `RF010`).

### 4.3. Simplificação Opcional de Campos Cadastrais (`RF003`)
* **Observação:** Dados bancários no cadastro de dentistas foram apontados como dispensáveis na rotina atual, embora não atrapalhem o uso.
* **Encaminhamento:** Registrado como melhoria desejável de usabilidade para **Requisitos/Design** (manter campos como não obrigatórios).

---
# Ata de Reunião – Validação com o Cliente (Sprint 5)
## 1. Pauta da Reunião
1. Apresentação da versão integrada do Sistema de Gestão Financeira da Clínica Integrare em ambiente local.
2. Validação dos fluxos de cadastro, registro de atendimentos, cálculo de repasses e relatórios.
3. Esclarecimento de dúvidas da equipe sobre regras de negócio (pagamentos parciais, dados bancários e auditoria).
4. Coleta de sugestões e ajustes finais da cliente.

---

## 2. Deliberações e Pedidos da Cliente

| Item | Tópico Discutido | Decisão / Pedido Formal da Cliente | Impacto / Área |
| :--- | :--- | :--- | :--- |
| **01** | **Pagamentos parciais ou pendentes** | Esclarecido que o sistema não precisa controlar o saldo devedor do paciente. Contudo, o repasse ao dentista deve ser calculado **apenas sobre o valor efetivamente pago** pelo paciente no momento do registro (se não pagou nada, não gera repasse; se pagou parcialmente, calcula-se a porcentagem apenas sobre o valor recebido). | Requisitos (`RF006`, `RN02`), Backend e Frontend |
| **02** | **Fechamento diário por profissional** | **Pedido de melhoria:** Criar uma visão/relatório de fechamento diário individual por dentista contendo: quantidade de atendimentos no dia, total gerado e valor a receber, disponível em tela ou exportação em PDF. | Requisitos (`RF009`), Design, Backend e Frontend |
| **03** | **Cadastro de Dentista (`RF003`)** | Validado que os campos atuais atendem bem. Dados bancários foram considerados opcionais/dispensáveis no dia a dia, priorizando nome, e-mail e regras de percentual (geral ou por procedimento). | Requisitos / Design |
| **04** | **Logs e Auditoria (`RNF009`)** | A cliente validou que o registro de acessos e auditoria é um bom recurso complementar para segurança e controle administrativo. | Mantido conforme implementado |
| **05** | **Aprovação Geral da Interface** | A cliente aprovou o design, a organização e a intuitividade das telas apresentadas, confirmando que o sistema atende ao objetivo central da clínica. | Geral |

---
