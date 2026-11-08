# Validações de negócio da API

A documentação interativa das rotas fica disponível em `/api` quando o backend está em execução. Este documento registra os critérios de aceite das três rotas adicionadas para as issues #43, #44 e #45.

## 1. Configurar regra de repasse

**Rota:** `PUT /professionals/{profissionalId}/repasses/{procedimentoId}`

- Exige token JWT e função `ADMIN`.
- Os dois IDs devem ser ObjectIds válidos; IDs de rota inválidos retornam `ID_INVALIDO`.
- O profissional e o procedimento precisam existir e estar ativos.
- `percentualPadrao` e `percentualComInsumoClinica` são obrigatórios e devem ser números entre 0 e 100, inclusive.
- Criar a regra quando ainda não existe; atualizar somente a regra do procedimento informado quando já existe.
- Alterar a regra não recalcula serviços existentes: o percentual aplicado já fica registrado em `regraAplicada` no momento do atendimento.

Códigos documentados: `ID_INVALIDO`, `PERCENTUAL_INVALIDO`, `PROFISSIONAL_NAO_ENCONTRADO`, `PROCEDIMENTO_NAO_ENCONTRADO`, `PROFISSIONAL_INATIVO`, `PROCEDIMENTO_INATIVO`. Ao registrar atendimento, uma regra legada com percentual inválido também é rejeitada como `REGRA_REPASSE_INVALIDA` (422).

## 2. Consultar histórico geral de serviços

**Rota:** `GET /servicos`

- Exige token JWT e função `ADMIN`.
- Aceita filtros opcionais `inicio` e `fim` no formato `DD/MM/AAAA`, `profissionalId`, `procedimentoId` e `statusRepasse`.
- Datas inexistentes, IDs inválidos, status inválido ou início posterior ao fim devem ser rejeitados como requisição inválida.
- A consulta usa valores financeiros e percentuais congelados no próprio serviço, e não lê a regra de repasse atual para recalcular registros históricos.
- Sem resultados, retorna `total: 0`, `servicos: []` e uma mensagem explicativa.

Códigos documentados: `DATA_INVALIDA`, `PERIODO_INVALIDO`, `PROFISSIONAL_ID_INVALIDO`, `PROCEDIMENTO_ID_INVALIDO`, `STATUS_REPASSE_INVALIDO`, `SEM_PERMISSAO`.

## 3. Listar repasses pendentes

**Rota:** `GET /repasses/pendentes`

- Exige token JWT e função `ADMIN` ou `ATENDENTE`.
- Retorna exclusivamente serviços cujo `statusRepasse` seja `PENDENTE`.
- Aceita filtros opcionais `inicio`, `fim` (ambos no formato `DD/MM/AAAA`) e `profissionalId`.
- Sem resultados, retorna `total: 0`, `servicos: []` e uma mensagem explicativa.

Códigos documentados: `DATA_INVALIDA`, `PERIODO_INVALIDO`, `PROFISSIONAL_ID_INVALIDO`, `SEM_PERMISSAO`.

## Formato padronizado de erro

As exceções HTTP mantêm o envelope de resposta legado e adicionam os campos `codigo` e `mensagem` para clientes e documentação. Exemplo:

```json
{
  "data": null,
  "status": 400,
  "message": "A data inicial deve ser anterior ou igual à data final.",
  "success": false,
  "timestamp": "2026-10-23T17:00:00.000Z",
  "codigo": "PERIODO_INVALIDO",
  "mensagem": "A data inicial deve ser anterior ou igual à data final."
}
```

> Ao abrir o Swagger (`/api`), confirme cada rota, perfil requerido, parâmetros, regras de negócio e status de erro. Para demonstrar a issue #43, teste as rotas usando os seeds de desenvolvimento e grave a evidência das respostas reais.
