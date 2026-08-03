/**
 * =============================================================================
 * NÚCLEO DE DESPESA — U3
 * =============================================================================
 *
 * Camada de domínio: funções puras, sem E/S e sem leitura de relógio (D-02).
 *
 * Bem menor que o de pagamento, e isso é fiel ao negócio: despesa é um número
 * com uma data e uma categoria. Não há situação a derivar, não há vigência, não
 * há terceiro a quem prestar contas.
 * =============================================================================
 */

import type { Cents } from './money'

export interface ExpenseRecord {
  readonly amount: Cents
  readonly categoryId: string
}

/** Total gasto, em centavos. */
export function totalSpent(expenses: readonly ExpenseRecord[]): Cents {
  return expenses.reduce((total, expense) => total + expense.amount, 0)
}

/**
 * Resultado do período: receitas menos despesas.
 *
 * ⚠️ **Pode ser negativo, e isso não é erro.** Um mês fechar no vermelho é
 * informação que o dono precisa ver — é literalmente a pergunta da US-15,
 * "saber se o mês fechou positivo".
 *
 * Truncar em zero, ou devolver o módulo, esconderia o prejuízo justamente de
 * quem precisa reagir a ele.
 */
export function periodResult(income: Cents, expenses: Cents): Cents {
  return income - expenses
}

/**
 * Total por categoria.
 *
 * Devolve mapa de identificador de categoria para total. A tradução para o
 * nome da categoria acontece na renderização — o domínio não conhece nomes,
 * que são dado do banco e mudam.
 */
export function groupByCategory(
  expenses: readonly ExpenseRecord[],
): ReadonlyMap<string, Cents> {
  const totals = new Map<string, Cents>()

  for (const expense of expenses) {
    totals.set(expense.categoryId, (totals.get(expense.categoryId) ?? 0) + expense.amount)
  }

  return totals
}
