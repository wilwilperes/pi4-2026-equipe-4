/** Arredonda para 2 casas decimais evitando o residuo de ponto flutuante (schema usa Float). */
export const roundCurrency = (valor: number): number =>
  Math.round((valor + Number.EPSILON) * 100) / 100;
