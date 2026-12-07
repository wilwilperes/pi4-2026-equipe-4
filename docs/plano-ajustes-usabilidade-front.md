# Plano de ajustes de usabilidade do front

## Contexto

A recomendação é refinar a interface, não redesenhá-la: a cliente aprovou a organização e a intuitividade geral, e o relatório de testes não registra bloqueios críticos. O plano prioriza os pontos de atrito dos fluxos financeiros e cadastrais, preservando padrões já existentes, como estados de carregamento, erro e lista vazia.

## Prioridades

| Prioridade | Telas | Ajustes planejados | Critério de aceite |
|---|---|---|---|
| **P0 — Regra financeira no registro** | Registro e detalhe de serviço | Alinhar a interface à regra validada pela cliente: calcular o repasse somente sobre o valor efetivamente recebido, inclusive em pagamento parcial ou zero, sem transformar o sistema em controle de dívidas. Distinguir claramente o valor do procedimento e o valor recebido, e mostrar a base do cálculo antes e depois do registro. Depende de alinhamento com a API e a regra de negócio, pois o formulário atual apresenta valor bruto e desconto, mas não deixa explícito o valor pago. | Cenários de pagamento integral, parcial e zero exibem o repasse esperado; nenhum saldo devedor é apresentado como funcionalidade. |
| **P1 — Simplificar cadastros** | Formulários de dentistas, pacientes, procedimentos e usuários | Manter identificação e campos obrigatórios em destaque. Identificar dados bancários como opcionais e avaliar agrupá-los em uma seção secundária, conforme o retorno da cliente. Explicar melhor a configuração de percentuais por procedimento e manter erros junto aos campos correspondentes. | Usuários de teste concluem cadastro e edição sem confundir campos opcionais com obrigatórios nem errar a configuração de repasse. |
| **P1 — Tornar consultas e filtros mais previsíveis** | Histórico de serviços, repasses pendentes, relatório por período e auditoria | Padronizar ordem, rótulos e ações de filtros; mostrar filtros aplicados e quantidade de resultados; manter opção clara de limpar filtros; explicar estados sem resultados e datas inválidas. | Usuários conseguem aplicar, identificar e limpar filtros sem ajuda; período e quantidade de resultados ficam visíveis. |
| **P1 — Melhorar o fluxo operacional** | Painel financeiro, registro de serviço e detalhe do serviço | Revisar os atalhos do painel para priorizar as tarefas frequentes da clínica. Após registrar, destacar o resultado financeiro e indicar claramente o próximo passo. Na tela de detalhe, dar mais destaque a status, valores e ações disponíveis. | No teste, o usuário encontra o registro de serviço a partir do painel e consegue confirmar valores e status no detalhe. |
| **P2 — Revisar navegação, responsividade e acessibilidade** | Layout e todas as telas autenticadas | Testar menu lateral, formulários, listas e tabelas em celular e teclado. Nas tabelas largas, garantir que a rolagem horizontal seja perceptível e não esconda ações ou informações essenciais; conferir foco visível e nomes acessíveis em controles. | Fluxos principais utilizáveis em larguras de celular e somente com teclado, sem controles inacessíveis ou conteúdo essencial oculto. |
| **P2 — Separar demonstração de dados reais** | Auditoria e demais telas com dados demonstrativos | Manter aviso explícito de demonstração e, quando a consulta real estiver disponível, substituir dados fictícios sem misturá-los com dados da API. Revisar também ações que ainda não têm suporte para evitar controles que pareçam disponíveis sem estarem. | Nenhum dado fictício é confundido com registro real; ações indisponíveis têm explicação clara. |

## Item relacionado, mas fora do ajuste visual

O relatório também registra o pedido de **fechamento diário individual por dentista**, com quantidade de atendimentos, total gerado e valor a receber, em tela ou PDF. Recomenda-se tratar esse pedido como uma funcionalidade a validar e especificar separadamente, antes de incluí-lo no escopo de implementação.

## Sequência sugerida

1. Validar com produto e backend a regra de valor efetivamente pago e os dados disponíveis na API.
2. Ajustar os fluxos de registro e confirmação financeira.
3. Refinar formulários, filtros e estados vazios e de erro.
4. Testar navegação, responsividade e acessibilidade nos fluxos principais.
5. Validar os ajustes com usuários da clínica e priorizar as observações restantes.

## Referências

- [Relatório da sessão de testes](./Relat%C3%B3rio%20da%20sess%C3%A3o%20de%20testes.md)
- [Tela de registro de serviço](../frontend/src/pages/RegistrarServico.tsx)
- [Formulário de dentista](../frontend/src/pages/dentistas/DentistaForm.tsx)
- [Painel financeiro](../frontend/src/pages/Dashboard.tsx)
- [Relatório por período](../frontend/src/pages/RelatorioPeriodo.tsx)
- [Auditoria](../frontend/src/pages/Auditoria.tsx)
