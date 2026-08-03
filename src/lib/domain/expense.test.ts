import { describe, expect, it } from 'vitest'
import fc from 'fast-check'

import { groupByCategory, periodResult, totalSpent } from './expense'
import { cents, expenseSet } from './generators'

/**
 * Núcleo de despesa — U3, US-15.
 *
 * Pequeno, e isso é fiel ao negócio: despesa é um número com uma data e uma
 * categoria. Não há situação a derivar nem vigência a respeitar.
 */

const expense = (amount: number, categoryId = 'cat-1') => ({ amount, categoryId })

describe('totalSpent', () => {
  it('soma as despesas', () => {
    expect(totalSpent([expense(50000), expense(12000)])).toBe(62000)
  })

  it('devolve zero em lista vazia', () => {
    expect(totalSpent([])).toBe(0)
  })
})

describe('periodResult', () => {
  it('devolve o saldo positivo', () => {
    expect(periodResult(500000, 320000)).toBe(180000)
  })

  it('devolve zero quando empata', () => {
    expect(periodResult(320000, 320000)).toBe(0)
  })

  /**
   * ⚠️ A verificação que impede um "conserto" bem-intencionado.
   *
   * Um mês no vermelho é literalmente a pergunta da US-15 — "saber se o mês
   * fechou positivo". Truncar em zero, ou devolver o módulo, esconderia o
   * prejuízo justamente de quem precisa reagir a ele.
   */
  it('devolve resultado negativo quando o mês fecha no vermelho', () => {
    expect(periodResult(200000, 320000)).toBe(-120000)
  })
})

describe('groupByCategory', () => {
  it('agrupa por categoria', () => {
    const result = groupByCategory([
      expense(10000, 'cat-1'),
      expense(5000, 'cat-2'),
      expense(2000, 'cat-1'),
    ])

    expect(result.get('cat-1')).toBe(12000)
    expect(result.get('cat-2')).toBe(5000)
  })

  it('devolve mapa vazio sem despesas', () => {
    expect(groupByCategory([]).size).toBe(0)
  })

  it('não inventa categoria ausente', () => {
    expect(groupByCategory([expense(10000, 'cat-1')]).get('cat-9')).toBeUndefined()
  })
})

describe('propriedades', () => {
  /** P-07 — o resultado é sempre a diferença exata, podendo ser negativo. */
  it('P-07: resultado do período = receitas − despesas, em centavos', () => {
    fc.assert(
      fc.property(cents(), cents(), (income, spent) => {
        const result = periodResult(income, spent)

        expect(result).toBe(income - spent)
        expect(Number.isInteger(result)).toBe(true)

        if (spent > income) {
          expect(result).toBeLessThan(0)
        }
      }),
    )
  })

  it('P-10: a soma dos grupos é igual ao total geral', () => {
    fc.assert(
      fc.property(expenseSet(), (expenses) => {
        const grouped = [...groupByCategory(expenses).values()].reduce(
          (total, value) => total + value,
          0,
        )

        // Nenhuma despesa se perde nem é contada duas vezes no agrupamento.
        expect(grouped).toBe(totalSpent(expenses))
      }),
    )
  })
})
